import Foundation

/// Konfiguracija aplikacije. Aplikacija uvek otvara javni server; ko pokreće sopstveni server,
/// igra u pregledaču na telefonu.
enum AppConfig {
    static let baseURL = URL(string: "https://skviz.rs")!

    /// Stranice ovog servera ostaju u aplikaciji, sve ostalo (Vikipedija, Discord, mejl) ide u pregledač.
    static func isGamePage(_ url: URL) -> Bool {
        url.scheme == "https" && url.host() == baseURL.host()
    }
}
