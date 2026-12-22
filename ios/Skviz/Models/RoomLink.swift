import Foundation

/// Link kojim je aplikacija otvorena → stranica igre koju treba učitati.
///
/// Universal Link `https://skviz.rs/?soba=ABCD` se učitava kakav jeste (sajt sam upiše kod sobe),
/// a `skviz://soba/ABCD` (QR kod, testiranje bez plaćenog naloga) postaje isti takav link.
enum RoomLink {
    /// Slova od kojih server pravi kodove soba (`novKod` u `server.js`).
    private static let codeLetters = Set("ABCDEFGHJKLMNPRSTUVZ")

    static func pageURL(from url: URL) -> URL? {
        if AppConfig.isGamePage(url) { return url }
        guard url.scheme == "skviz", url.host() == "soba",
              let code = validated(url.lastPathComponent) else { return nil }
        var components = URLComponents(url: AppConfig.baseURL, resolvingAgainstBaseURL: false)
        components?.path = "/"
        components?.queryItems = [URLQueryItem(name: "soba", value: code)]
        return components?.url
    }

    private static func validated(_ value: String) -> String? {
        let code = value.uppercased()
        return code.count == 4 && code.allSatisfy(codeLetters.contains) ? code : nil
    }
}
