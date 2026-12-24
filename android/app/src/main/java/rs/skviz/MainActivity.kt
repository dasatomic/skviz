package rs.skviz

import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.text.InputType
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.JsResult
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.FrameLayout
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature

/**
 * Skviz kao Android aplikacija: preko celog ekrana prikazuje isti veb-klijent (public/) sa servera –
 * podrazumevano https://skviz.rs, a može i kućni server (http://<IP računara>:3000).
 * Igra se ne menja u aplikaciji: nova pitanja i izmene stižu sa servera, bez nove verzije aplikacije.
 */
class MainActivity : ComponentActivity() {

    companion object {
        const val PODRAZUMEVANI_SERVER = "https://skviz.rs"
        private const val KLJUC_SERVER = "server"
        /** ime objekta u stranici: window.SkvizAndroid.postMessage('server') */
        private const val MOST = "SkvizAndroid"
        /** dugmad na ekranu greške (lokalna stranica bez porekla) – presreće ih shouldOverrideUrlLoading */
        private const val SEMA_GRESKE = "skviz-aplikacija"
    }

    private lateinit var web: WebView
    private val prefs by lazy { getSharedPreferences("skviz", Context.MODE_PRIVATE) }

    private var server: String
        get() = prefs.getString(KLJUC_SERVER, null) ?: PODRAZUMEVANI_SERVER
        set(v) = prefs.edit().putString(KLJUC_SERVER, v).apply()

    /** prikazan je ekran greške – „Nazad“ tada zatvara aplikaciju (inače bi ponovo učitao adresu koja ne radi) */
    private var naGresci = false
    /** posle „Pokušaj ponovo“ / promene servera istorija se briše čim se stranica učita (bez ekrana greške u njoj) */
    private var obrisiIstoriju = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // ekran se ne gasi dok traje pitanje
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        val koren = FrameLayout(this).apply { setBackgroundColor(Color.parseColor("#0E1621")) }
        web = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#0E1621"))
            layoutParams = FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        }
        koren.addView(web)
        setContentView(koren)

        // Android 15+ crta aplikaciju ispod sistemskih traka – stranica se pomera da ništa ne bude ispod njih,
        // a i iznad tastature (adjustResize više ne radi sam kad se crta ispod traka)
        ViewCompat.setOnApplyWindowInsetsListener(koren) { v, insets ->
            val trake = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val tastatura = insets.getInsets(WindowInsetsCompat.Type.ime())
            v.setPadding(trake.left, trake.top, trake.right, maxOf(trake.bottom, tastatura.bottom))
            WindowInsetsCompat.CONSUMED
        }

        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true                  // ja.id, ime, avatar, pismo… (localStorage)
            mediaPlaybackRequiresUserGesture = false  // zvučni efekti i melodije
            userAgentString = "$userAgentString SkvizAndroid/${verzija()}"
        }
        postaviMost()
        web.webViewClient = Klijent()
        web.webChromeClient = Dijalozi()

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() = nazad()
        })

        if (savedInstanceState != null) web.restoreState(savedInstanceState)
        else web.loadUrl(adresaIz(intent) ?: server)
    }

    /** redni broj pritiska „Nazad“ čiji se odgovor čeka; 0 = ništa se ne čeka (zakasneo odgovor starog pritiska se zanemaruje) */
    private var nazadCeka = 0
    private var nazadBroj = 0
    /** stranica predugo ne odgovara – aplikacija sama pita za izlaz */
    private var nazadIsteklo = false
    private var pitanjeIzlaza: AlertDialog? = null
    private val nazadIstek = Runnable { nazadIsteklo = true; pitajZaIzlaz() }
    /** otvoren je alert/confirm iz stranice: njen JavaScript stoji, pa se „Nazad“ ne šalje */
    private var jsDijalog = false

    /**
     * „Nazad“: ekrani igre (lobi, pitanje, meni…) nisu u istoriji WebView-a, pa prvo odlučuje stranica
     * (window.skvizNazad u public/app.js). Istorija stranica važi samo kad stranica odgovori da te funkcije
     * nema (urednik, politika privatnosti, stariji kućni server). Zauzeta stranica nije isto što i to:
     * aplikacija se tada ne zatvara sama, nego posle 3 s pita.
     */
    private fun nazad() {
        if (naGresci) { finish(); return }
        if (jsDijalog) return
        if (nazadCeka != 0) { if (nazadIsteklo) pitajZaIzlaz(); return }
        val broj = ++nazadBroj
        nazadCeka = broj
        web.postDelayed(nazadIstek, 3000)
        // vreme pritiska: stranica zanemaruje pritisak koji je stigao dok je njeno pitanje bilo otvoreno
        val poziv = "window.skvizNazad ? window.skvizNazad(${System.currentTimeMillis()}) : null"
        web.evaluateJavascript(poziv) { odgovor ->
            if (nazadCeka != broj || isFinishing || isDestroyed) return@evaluateJavascript
            ponistiNazad()
            when (odgovor) {
                "\"obradjeno\"" -> {}
                "\"izlaz\"" -> finish()
                else -> if (web.canGoBack()) web.goBack() else finish()
            }
        }
    }

    private fun ponistiNazad() {
        nazadCeka = 0
        nazadIsteklo = false
        web.removeCallbacks(nazadIstek)
        pitanjeIzlaza?.dismiss()
        pitanjeIzlaza = null
    }

    private fun pitajZaIzlaz() {
        if (isFinishing || isDestroyed || pitanjeIzlaza?.isShowing == true) return
        pitanjeIzlaza = AlertDialog.Builder(this)
            .setMessage("Igra trenutno ne odgovara. Zatvoriti aplikaciju?")
            .setPositiveButton("Da") { _, _ -> finish() }
            .setNegativeButton("Ne", null)
            .show()
    }

    override fun onDestroy() {
        ponistiNazad()
        super.onDestroy()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        adresaIz(intent)?.let { web.loadUrl(it) }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onResume() { super.onResume(); web.onResume() }
    override fun onPause() { web.onPause(); super.onPause() }

    private fun verzija(): String = try {
        packageManager.getPackageInfo(packageName, 0).versionName ?: "?"
    } catch (_: Exception) { "?" }

    /** link https://skviz.rs/… (npr. poziv u sobu) kojim je aplikacija otvorena */
    private fun adresaIz(intent: Intent?): String? =
        intent?.data?.takeIf { it.scheme == "https" && it.host == "skviz.rs" }?.toString()

    /** poreklo (šema://host[:port]) servera, kako ga traži addWebMessageListener */
    private fun poreklo(adresa: String): String? {
        val u = Uri.parse(adresa)
        val host = u.host?.takeIf { it.isNotEmpty() } ?: return null
        return "${u.scheme}://$host" + (if (u.port != -1) ":${u.port}" else "")
    }

    /**
     * window.SkvizAndroid samo u stranicama servera igre i skviz.rs – ne i u tuđim iframe-ovima
     * (mediji) niti na drugim sajtovima. Pri promeni servera se postavlja iznova, za novo poreklo.
     */
    private fun postaviMost() {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return
        WebViewCompat.removeWebMessageListener(web, MOST)
        val dozvoljeno = setOfNotNull(poreklo(PODRAZUMEVANI_SERVER), poreklo(server))
        try {
            WebViewCompat.addWebMessageListener(web, MOST, dozvoljeno) { _, poruka, _, glavniOkvir, _ ->
                if (glavniOkvir && poruka.data == "server") dijalogServera()
            }
        } catch (_: IllegalArgumentException) {
            // neispravno poreklo – bez mosta stranica samo ne prikazuje link „Server“
        }
    }

    /** učitava server posle greške ili promene servera; stara istorija (sa ekranom greške) se briše */
    private fun ucitajServer() {
        obrisiIstoriju = true
        web.loadUrl(server)
    }

    /** stranice servera (i skviz.rs) ostaju u aplikaciji, sve ostalo (Vikipedija, GitHub, mejl) ide u pregledač */
    private fun nasaAdresa(uri: Uri): Boolean {
        val s = Uri.parse(server)
        return (uri.host == s.host && uri.port == s.port) || uri.host == "skviz.rs"
    }

    private fun otvoriSpolja(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE))
        } catch (_: ActivityNotFoundException) {}
    }

    private inner class Klijent : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, req: WebResourceRequest): Boolean {
            val uri = req.url
            if (uri.scheme == SEMA_GRESKE) {
                when (uri.host) {
                    "ponovo" -> ucitajServer()
                    "server" -> dijalogServera()
                }
                return true
            }
            if ((uri.scheme == "http" || uri.scheme == "https") && nasaAdresa(uri)) return false
            otvoriSpolja(uri)
            return true
        }

        override fun onPageStarted(view: WebView, url: String?, favicon: Bitmap?) {
            // ekran greške se učitava kao about:blank – sve ostalo znači da greška više nije prikazana
            if (url != null && url.startsWith("http")) naGresci = false
            ponistiNazad() // odgovor stare stranice više ne važi
        }

        override fun onPageFinished(view: WebView, url: String?) {
            if (obrisiIstoriju && !naGresci && url != null && url.startsWith("http")) {
                obrisiIstoriju = false
                view.clearHistory()
            }
        }

        override fun onReceivedError(view: WebView, req: WebResourceRequest, err: WebResourceError) {
            if (req.isForMainFrame) prikaziGresku(req.url.toString())
        }

        // proces koji crta stranicu je pao ili ga je sistem ugasio (malo memorije, npr. uz 3D medije):
        // bez ovoga pada cela aplikacija – ovako se aktivnost napravi iznova i igra se vrati (soba je u localStorage)
        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            (view.parent as? ViewGroup)?.removeView(view)
            view.destroy()
            recreate()
            return true
        }
    }

    /** alert/confirm iz igre („Prekinuti igru?“, „Izaći iz sobe?“) kao obični Android dijalozi */
    private inner class Dijalozi : WebChromeClient() {
        override fun onJsAlert(view: WebView, url: String, poruka: String, rez: JsResult): Boolean {
            ponistiNazad()
            jsDijalog = true
            AlertDialog.Builder(this@MainActivity)
                .setMessage(poruka)
                .setPositiveButton("U redu") { _, _ -> rez.confirm() }
                .setOnCancelListener { rez.confirm() }
                .setOnDismissListener { jsDijalog = false }
                .show()
            return true
        }

        override fun onJsConfirm(view: WebView, url: String, poruka: String, rez: JsResult): Boolean {
            ponistiNazad()
            jsDijalog = true
            AlertDialog.Builder(this@MainActivity)
                .setMessage(poruka)
                .setPositiveButton("Da") { _, _ -> rez.confirm() }
                .setNegativeButton("Ne") { _, _ -> rez.cancel() }
                .setOnCancelListener { rez.cancel() }
                .setOnDismissListener { jsDijalog = false }
                .show()
            return true
        }
    }

    private fun dijalogServera() {
        val polje = EditText(this).apply {
            setText(server)
            setSelectAllOnFocus(true)
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI
            hint = "192.168.1.10:3000"
        }
        val okvir = FrameLayout(this).apply {
            val m = (20 * resources.displayMetrics.density).toInt()
            setPadding(m, m / 2, m, 0)
            addView(polje)
        }
        AlertDialog.Builder(this)
            .setTitle("Server igre")
            .setMessage("skviz.rs ili adresa kućnog računara na kome radi „node server.js“ (npr. 192.168.1.10:3000).")
            .setView(okvir)
            .setPositiveButton("Poveži") { _, _ -> normalizuj(polje.text.toString())?.let { promeniServer(it) } }
            .setNeutralButton("skviz.rs") { _, _ -> promeniServer(PODRAZUMEVANI_SERVER) }
            .setNegativeButton("Otkaži", null)
            .show()
    }

    private fun promeniServer(adresa: String) {
        server = adresa
        postaviMost()
        ucitajServer()
    }

    /**
     * „192.168.1.10“ → http://192.168.1.10:3000, „skviz.rs“ → https://skviz.rs;
     * adresa ukucana sa šemom (http://kviz.lan) ostaje kakva jeste – i bez porta
     */
    private fun normalizuj(unos: String): String? {
        var a = unos.trim().trimEnd('/')
        if (a.isEmpty()) return null
        if (!a.contains("://")) {
            val m = Regex("""^(\d{1,3}(\.\d{1,3}){3}|localhost|[^.:/]+\.local|[^.:/]+)(:\d+)?$""").matchEntire(a)
            a = when {
                m == null -> "https://$a"                         // domen: skviz.rs
                m.groupValues[3].isEmpty() -> "http://$a:3000"    // IP, localhost, ime računara – podrazumevani port
                else -> "http://$a"
            }
        }
        val u = Uri.parse(a)
        if (u.scheme != "http" && u.scheme != "https") return null
        if (u.host.isNullOrEmpty()) return null
        return a
    }

    private fun prikaziGresku(adresa: String) {
        naGresci = true
        val esc = { s: String -> s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;") }
        val html = """
            <!doctype html><html lang="sr"><head><meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <style>
              body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center;
                     background: #0E1621; color: #e8eef5; font: 17px system-ui, sans-serif; text-align: center; padding: 24px; box-sizing: border-box; }
              h1 { font-size: 24px; margin: 0 0 12px; }
              p { color: #9fb0c2; margin: 0 0 8px; max-width: 340px; }
              code { color: #45bde8; word-break: break-all; }
              a { display: block; width: 260px; margin: 10px auto 0; padding: 14px; border-radius: 14px; box-sizing: border-box;
                  font: 600 17px system-ui, sans-serif; background: #22303f; color: #e8eef5; text-decoration: none; }
              a.glavno { background: #ffd23f; color: #1a1a1a; margin-top: 24px; }
            </style></head><body>
              <h1>Нема везе са сервером</h1>
              <p>Није успело отварање <code>${esc(adresa)}</code>.</p>
              <p>Провери интернет, односно да ли је рачунар са игром упаљен и на истој Wi-Fi мрежи.</p>
              <a class="glavno" href="$SEMA_GRESKE://ponovo">Покушај поново</a>
              <a href="$SEMA_GRESKE://server">Промени сервер</a>
            </body></html>
        """.trimIndent()
        web.loadDataWithBaseURL(null, html, "text/html", "utf-8", null)
    }
}
