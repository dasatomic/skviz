package rs.skviz

import android.annotation.SuppressLint
import android.app.AlertDialog
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.text.InputType
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.JsResult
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

/**
 * Skviz kao Android aplikacija: preko celog ekrana prikazuje isti veb-klijent (public/) sa servera –
 * podrazumevano https://skviz.rs, a može i kućni server (http://<IP računara>:3000).
 * Igra se ne menja u aplikaciji: nova pitanja i izmene stižu sa servera, bez nove verzije aplikacije.
 */
class MainActivity : ComponentActivity() {

    companion object {
        const val PODRAZUMEVANI_SERVER = "https://skviz.rs"
        private const val KLJUC_SERVER = "server"
    }

    private lateinit var web: WebView
    private val prefs by lazy { getSharedPreferences("skviz", Context.MODE_PRIVATE) }

    private var server: String
        get() = prefs.getString(KLJUC_SERVER, null) ?: PODRAZUMEVANI_SERVER
        set(v) = prefs.edit().putString(KLJUC_SERVER, v).apply()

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
            userAgentString = "$userAgentString SkvizAndroid/${BuildConfigInfo.verzija(this@MainActivity)}"
        }
        web.addJavascriptInterface(Most(), "SkvizAndroid")
        web.webViewClient = Klijent()
        web.webChromeClient = Dijalozi()

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (web.canGoBack()) web.goBack() else finish()
            }
        })

        if (savedInstanceState != null) web.restoreState(savedInstanceState)
        else web.loadUrl(adresaIz(intent) ?: server)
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

    /** link https://skviz.rs/… (npr. poziv u sobu) kojim je aplikacija otvorena */
    private fun adresaIz(intent: Intent?): String? =
        intent?.data?.takeIf { it.scheme == "https" && it.host == "skviz.rs" }?.toString()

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
            if ((uri.scheme == "http" || uri.scheme == "https") && nasaAdresa(uri)) return false
            otvoriSpolja(uri)
            return true
        }

        override fun onReceivedError(view: WebView, req: WebResourceRequest, err: WebResourceError) {
            if (req.isForMainFrame) prikaziGresku(req.url.toString())
        }
    }

    /** alert/confirm iz igre („Prekinuti igru?“, „Izaći iz sobe?“) kao obični Android dijalozi */
    private inner class Dijalozi : WebChromeClient() {
        override fun onJsAlert(view: WebView, url: String, poruka: String, rez: JsResult): Boolean {
            AlertDialog.Builder(this@MainActivity)
                .setMessage(poruka)
                .setPositiveButton("U redu") { _, _ -> rez.confirm() }
                .setOnCancelListener { rez.confirm() }
                .show()
            return true
        }

        override fun onJsConfirm(view: WebView, url: String, poruka: String, rez: JsResult): Boolean {
            AlertDialog.Builder(this@MainActivity)
                .setMessage(poruka)
                .setPositiveButton("Da") { _, _ -> rez.confirm() }
                .setNegativeButton("Ne") { _, _ -> rez.cancel() }
                .setOnCancelListener { rez.cancel() }
                .show()
            return true
        }
    }

    /** ono što stranica može da pozove: window.SkvizAndroid.promeniServer() … */
    inner class Most {
        @JavascriptInterface fun promeniServer() = runOnUiThread { dijalogServera() }
        @JavascriptInterface fun ponovo() = runOnUiThread { web.loadUrl(server) }
        @JavascriptInterface fun server(): String = server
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
            .setPositiveButton("Poveži") { _, _ ->
                normalizuj(polje.text.toString())?.let { server = it; web.clearHistory(); web.loadUrl(it) }
            }
            .setNeutralButton("skviz.rs") { _, _ ->
                server = PODRAZUMEVANI_SERVER; web.loadUrl(PODRAZUMEVANI_SERVER)
            }
            .setNegativeButton("Otkaži", null)
            .show()
    }

    /** „192.168.1.10“ → http://192.168.1.10:3000, „skviz.rs“ → https://skviz.rs */
    private fun normalizuj(unos: String): String? {
        var a = unos.trim().trimEnd('/')
        if (a.isEmpty()) return null
        if (!a.contains("://")) {
            val ipIliLokalno = Regex("""^(\d{1,3}(\.\d{1,3}){3}|localhost|[^.]+\.local)(:\d+)?$""").matches(a)
            a = (if (ipIliLokalno) "http://" else "https://") + a
        }
        val u = Uri.parse(a)
        if (u.host.isNullOrEmpty()) return null
        if (u.scheme == "http" && u.port == -1) a = "http://${u.host}:3000"
        return a
    }

    private fun prikaziGresku(adresa: String) {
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
              button { display: block; width: 260px; margin: 10px auto 0; padding: 14px; border: 0; border-radius: 14px;
                       font: 600 17px system-ui, sans-serif; background: #22303f; color: #e8eef5; }
              button.glavno { background: #ffd23f; color: #1a1a1a; margin-top: 24px; }
            </style></head><body>
              <h1>Нема везе са сервером</h1>
              <p>Није успело отварање <code>${esc(adresa)}</code>.</p>
              <p>Провери интернет, односно да ли је рачунар са игром упаљен и на истој Wi-Fi мрежи.</p>
              <button class="glavno" onclick="SkvizAndroid.ponovo()">Покушај поново</button>
              <button onclick="SkvizAndroid.promeniServer()">Промени сервер</button>
            </body></html>
        """.trimIndent()
        web.loadDataWithBaseURL(null, html, "text/html", "utf-8", null)
    }
}

private object BuildConfigInfo {
    fun verzija(ctx: Context): String = try {
        ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName ?: "?"
    } catch (_: Exception) { "?" }
}
