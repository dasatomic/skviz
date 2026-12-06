import Foundation

/// Delovi teksta između `$…$` (matematika, kôd) – isto pravilo kao `matTekst` u `public/app.js`:
/// `$…$` ostaje latinicom, znaci `$` se ne prikazuju, a zapis se pretvara u čitljiv tekst:
/// `x^{2}` → x², `H_{2}O` → H₂O, `√{2}` → √2, `\vec{F}` → F⃗, `{1|2}` → 1/2; `\|`, `\{`, `\}` su obični znaci.
enum MathText {
    /// Isti obrazac kao na sajtu: `$` pa bar jedan znak koji nije `$`, pa `$`.
    private static let segment = try! NSRegularExpression(pattern: #"\$([^$]+)\$"#)

    /// Tekst podeljen na obične delove (`isMath == false`) i matematiku (već pretvorenu, bez `$`).
    static func split(_ text: String) -> [(text: String, isMath: Bool)] {
        guard text.contains("$") else { return [(text, false)] }
        let ns = text as NSString
        var parts: [(String, Bool)] = []
        var last = 0
        for match in segment.matches(in: text, range: NSRange(location: 0, length: ns.length)) {
            if match.range.location > last {
                parts.append((ns.substring(with: NSRange(location: last, length: match.range.location - last)), false))
            }
            parts.append((render(ns.substring(with: match.range(at: 1))), true))
            last = match.range.location + match.range.length
        }
        if last < ns.length { parts.append((ns.substring(from: last), false)) }
        return parts
    }

    /// Jedan matematički izraz (sadržaj između `$…$`) kao običan tekst.
    static func render(_ math: String) -> String {
        var x = math
            .replacingOccurrences(of: #"\|"#, with: "\u{1}")
            .replacingOccurrences(of: #"\{"#, with: "\u{2}")
            .replacingOccurrences(of: #"\}"#, with: "\u{3}")
        // unutrašnji zapisi prvo (bez zagrada unutra), dok ima promena – kao do/while na sajtu
        var before: String
        repeat {
            before = x
            x = replace(#"√\{([^{}]*)\}"#, in: x) { "√" + grouped($0[0]) }
            x = replace(#"\\vec\{([^{}]*)\}"#, in: x) { $0[0] + "\u{20D7}" }
            x = replace(#"\^\{([^{}|]*)\}"#, in: x) { mapped($0[0], superscripts) ?? "^(\($0[0]))" }
            x = replace(#"_\{([^{}|]*)\}"#, in: x) { mapped($0[0], subscripts) ?? "_(\($0[0]))" }
            x = replace(#"\{([^{}|]*)\|([^{}|]*)\}"#, in: x) { grouped($0[0]) + "/" + grouped($0[1]) }
        } while x != before
        return x
            .replacingOccurrences(of: "\u{1}", with: "|")
            .replacingOccurrences(of: "\u{2}", with: "{")
            .replacingOccurrences(of: "\u{3}", with: "}")
    }

    /// Složen izraz u zagradi (`√(a+b)`, `(a+1)/2`), jednostavan bez nje (`√2`, `1/2`).
    private static func grouped(_ s: String) -> String {
        let simple = s.unicodeScalars.allSatisfy { CharacterSet.alphanumerics.contains($0) || ",.²³¹⁰⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉".unicodeScalars.contains($0) }
        return simple && !s.isEmpty ? s : "(\(s))"
    }

    private static func mapped(_ s: String, _ table: [Character: Character]) -> String? {
        var out = ""
        for ch in s {
            guard let m = table[ch] else { return nil }
            out.append(m)
        }
        return s.isEmpty ? nil : out
    }

    private static let superscripts: [Character: Character] = [
        "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
        "+": "⁺", "-": "⁻", "−": "⁻", "=": "⁼", "(": "⁽", ")": "⁾", "n": "ⁿ", "i": "ⁱ", "x": "ˣ",
    ]

    private static let subscripts: [Character: Character] = [
        "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉",
        "+": "₊", "-": "₋", "−": "₋", "=": "₌", "(": "₍", ")": "₎",
        "a": "ₐ", "e": "ₑ", "o": "ₒ", "x": "ₓ", "h": "ₕ", "k": "ₖ", "l": "ₗ", "m": "ₘ", "n": "ₙ", "p": "ₚ", "s": "ₛ", "t": "ₜ",
    ]

    /// Zamena po regularnom izrazu; `make` dobija grupe pogotka.
    private static func replace(_ pattern: String, in text: String, _ make: ([String]) -> String) -> String {
        guard let re = cache(pattern) else { return text }
        let ns = text as NSString
        var out = ""
        var last = 0
        for m in re.matches(in: text, range: NSRange(location: 0, length: ns.length)) {
            out += ns.substring(with: NSRange(location: last, length: m.range.location - last))
            let groups = (1..<m.numberOfRanges).map { ns.substring(with: m.range(at: $0)) }
            out += make(groups)
            last = m.range.location + m.range.length
        }
        return out + ns.substring(from: last)
    }

    private static let lock = NSLock()
    nonisolated(unsafe) private static var regexes: [String: NSRegularExpression] = [:]

    private static func cache(_ pattern: String) -> NSRegularExpression? {
        lock.withLock {
            if let re = regexes[pattern] { return re }
            let re = try? NSRegularExpression(pattern: pattern)
            regexes[pattern] = re
            return re
        }
    }
}
