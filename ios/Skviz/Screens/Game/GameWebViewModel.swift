import SwiftUI
import WebKit

/// Drži `WKWebView` sa igrom: šta se učitava, šta ide u pregledač i kada se prikazuje ekran greške.
///
/// Igrač se ne čuva u aplikaciji: veb-klijent sam pamti tajni id, ime, avatar i sobu u `localStorage`
/// (trajni `WKWebsiteDataStore.default()`), pa ga ponovo otvaranje https://skviz.rs vraća u sobu.
@MainActor
final class GameWebViewModel: NSObject, ObservableObject {
    /// Glavna stranica nije mogla da se otvori (nema interneta, server ne odgovara ili vraća 5xx).
    @Published private(set) var connectionFailed = false
    /// Stranica sama pazi na isečak i kućni indikator (`viewport-fit=cover` + `env(safe-area-inset-*)`
    /// u `public/style.css`) – to važi samo za igru (`/`) i TV ekran (`/ekran`). Ostale stranice
    /// (urednik pitanja) se prikazuju unutar bezbedne oblasti.
    @Published private(set) var pageHandlesSafeArea = true

    let webView: WKWebView
    /// Poslednja stranica koju je aplikacija tražila – nju ponavlja „Pokušaj ponovo“.
    private var requestedURL = AppConfig.baseURL
    private var urlObservation: NSKeyValueObservation?

    /// Stranice servera koje same crtaju preko celog ekrana (obe služe `index.html`).
    private static let fullScreenPaths: Set<String> = ["/", "/ekran"]

    override init() {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.allowsInlineMediaPlayback = true
        configuration.mediaTypesRequiringUserActionForPlayback = []  // zvučni efekti i melodije
        // Stranica po ovome zna da je u aplikaciji (sakriva „Instaliraj aplikaciju“).
        configuration.userContentController.addUserScript(WKUserScript(
            source: "window.SkvizIOS = true;", injectionTime: .atDocumentStart, forMainFrameOnly: true))

        webView = WKWebView(frame: .zero, configuration: configuration)
        super.init()

        let background = UIColor(named: "Background") ?? .black
        webView.isOpaque = false
        webView.backgroundColor = background
        webView.scrollView.backgroundColor = background
        // Bezbednu oblast određuje GameScreen (pageHandlesSafeArea), ne automatski umetak skrolovanja.
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.allowsLinkPreview = false
        #if DEBUG
        webView.isInspectable = true  // Safari → Develop
        #endif
        webView.navigationDelegate = self
        webView.uiDelegate = self
        // `url` se menja i bez navigacije (hash, pushState), pa se prati preko KVO-a.
        urlObservation = webView.observe(\.url, options: [.initial, .new]) { [weak self] _, _ in
            Task { @MainActor in self?.pageChanged() }
        }
        open(AppConfig.baseURL)
    }

    func open(_ url: URL) {
        requestedURL = url
        webView.load(URLRequest(url: url))
    }

    func retry() {
        open(requestedURL)
    }

    /// Na igri (`/`) „nazad“ nema smisla (jedna stranica, vraćao bi na TV ekran ili urednik), a na ostalim
    /// stranicama je povlačenje sa ivice jedini put nazad (TV ekran nema link ka početnoj).
    private func pageChanged() {
        let path = webView.url?.path() ?? "/"
        let isGame = path.isEmpty || path == "/"
        webView.allowsBackForwardNavigationGestures = !isGame
        let handlesSafeArea = path.isEmpty || Self.fullScreenPaths.contains(path)
        if pageHandlesSafeArea != handlesSafeArea { pageHandlesSafeArea = handlesSafeArea }
    }

    private func openOutside(_ url: URL) {
        UIApplication.shared.open(url)
    }

    private func loadFailed(_ error: Error) {
        let error = error as NSError
        // Prekinuto novim učitavanjem ili odlukom iz decidePolicyFor – nije greška veze.
        if error.domain == NSURLErrorDomain, error.code == NSURLErrorCancelled { return }
        if error.domain == "WebKitErrorDomain", error.code == 102 { return }
        connectionFailed = true
    }
}

extension GameWebViewModel: WKNavigationDelegate {
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = navigationAction.request.url else { return .cancel }
        // Ugrađeni sadržaj (mape, video u medijima pitanja) se ne dira; ovde se odlučuje samo o glavnoj stranici.
        guard navigationAction.targetFrame?.isMainFrame ?? true else { return .allow }
        if AppConfig.isGamePage(url) || ["about", "blob", "data"].contains(url.scheme) { return .allow }
        openOutside(url)
        return .cancel
    }

    /// 5xx na glavnoj stranici (server se restartuje pri deploy-u, nginx vraća 502) → ekran „Nema veze“
    /// umesto stranice greške, na kojoj ne bi bilo dugmeta „Pokušaj ponovo“.
    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse) async -> WKNavigationResponsePolicy {
        if navigationResponse.isForMainFrame,
           let response = navigationResponse.response as? HTTPURLResponse, response.statusCode >= 500 {
            connectionFailed = true
            return .cancel
        }
        return .allow
    }

    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) {
        connectionFailed = false
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        loadFailed(error)
    }

    /// Veza je pukla posle početka učitavanja – stranica je ostala nedovršena.
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        loadFailed(error)
    }

    /// Sistem je ugasio proces koji crta stranicu (malo memorije, npr. uz 3D medije). Ponovo se otvara
    /// početna, a ne ista stranica: klijent iz `localStorage` sam vraća igrača u sobu.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        open(AppConfig.baseURL)
    }
}

extension GameWebViewModel: WKUIDelegate {
    /// `target="_blank"` (Discord, Telegram, Vikipedija): stranice igre u istom prikazu, ostalo u pregledaču.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url {
            if AppConfig.isGamePage(url) { webView.load(URLRequest(url: url)) } else { openOutside(url) }
        }
        return nil
    }

    // Igra ima sopstvene dijaloge, ali urednik pitanja koristi `confirm` („Imaš izmene koje nisu
    // predložene…“). Bez ovoga WKWebView tiho preskače `alert`, a `confirm` uvek vraća „ne“.

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo) async {
        _ = await showDialog(message, cancelTitle: nil)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo) async -> Bool {
        await showDialog(message, cancelTitle: "Откажи")
    }

    /// Prikazuje sistemski dijalog i vraća da li je izabrano „У реду“.
    private func showDialog(_ message: String, cancelTitle: String?) async -> Bool {
        guard let presenter = topViewController() else { return false }
        return await withCheckedContinuation { continuation in
            let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
            if let cancelTitle {
                alert.addAction(UIAlertAction(title: cancelTitle, style: .cancel) { _ in continuation.resume(returning: false) })
            }
            alert.addAction(UIAlertAction(title: "У реду", style: .default) { _ in continuation.resume(returning: true) })
            presenter.present(alert, animated: true)
        }
    }

    private func topViewController() -> UIViewController? {
        var top = webView.window?.rootViewController
        while let presented = top?.presentedViewController { top = presented }
        return top
    }
}
