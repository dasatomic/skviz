import SwiftUI
import WebKit

/// Jedini ekran aplikacije: igra preko celog ekrana, a kad nema veze – poruka i „Pokušaj ponovo“.
struct GameScreen: View {
    @EnvironmentObject private var game: GameWebViewModel
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        ZStack {
            Color("Background").ignoresSafeArea()
            // Tastaturu WKWebView obrađuje sam; isečak i kućni indikator samo stranice koje to umeju.
            GameWebView(webView: game.webView)
                .ignoresSafeArea(.keyboard)
                .ignoresSafeArea(.container, edges: game.pageHandlesSafeArea ? .all : [])
            if game.connectionFailed {
                ConnectionErrorView(retry: game.retry)
            }
        }
        .preferredColorScheme(.dark)
        // Ekran se ne gasi dok je aplikacija otvorena (pitanje traje, telefon leži na stolu).
        .onChange(of: scenePhase, initial: true) { _, phase in
            UIApplication.shared.isIdleTimerDisabled = phase == .active
        }
    }
}

private struct GameWebView: UIViewRepresentable {
    let webView: WKWebView

    func makeUIView(context: Context) -> WKWebView { webView }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

private struct ConnectionErrorView: View {
    let retry: () -> Void

    var body: some View {
        VStack(spacing: 16) {
            Text("Нема везе са сервером")
                .font(.title2.bold())
            Text("Провери да ли је телефон на интернету, па покушај поново.")
                .multilineTextAlignment(.center)
                .foregroundStyle(.secondary)
            Button("Покушај поново", action: retry)
                .buttonStyle(.borderedProminent)
                .controlSize(.large)
                .foregroundStyle(Color("Background"))
                .padding(.top, 8)
        }
        .padding(32)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color("Background").ignoresSafeArea())
    }
}
