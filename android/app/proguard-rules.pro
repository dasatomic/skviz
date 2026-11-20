# metode koje stranica poziva preko window.SkvizAndroid ne smeju da se preimenuju
-keepclassmembers class rs.skviz.MainActivity$Most {
    @android.webkit.JavascriptInterface <methods>;
}
