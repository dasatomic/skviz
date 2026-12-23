import SwiftUI

/// Skviz kao iOS aplikacija: preko celog ekrana prikazuje isti veb-klijent (`public/`) sa https://skviz.rs.
/// Igra se ne menja u aplikaciji: nova pitanja, igre i izmene stižu sa servera, bez nove verzije aplikacije.
@main
struct SkvizApp: App {
    @StateObject private var game = GameWebViewModel()

    var body: some Scene {
        WindowGroup {
            GameScreen()
                .environmentObject(game)
                .onOpenURL { url in
                    if let page = RoomLink.pageURL(from: url) { game.open(page) }
                }
        }
    }
}
