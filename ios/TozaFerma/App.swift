// Toza ferma: o'yin fayllari (oyin) to'liq ekranli WKWebView ichida, internetsiz ochiladi.
import AVFoundation
import UIKit
import UserNotifications
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Telefon ovozsiz rejimda bo'lsa, o'yin ham jim turadi; o'yinchining o'z musiqasi to'xtab qolmaydi
        try? AVAudioSession.sharedInstance().setCategory(.ambient)
        UNUserNotificationCenter.current().delegate = self
        application.isIdleTimerDisabled = true
        return true
    }

    /// O'yin ochiq turganda xabar chiqarilmaydi
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler done: @escaping (UNNotificationPresentationOptions) -> Void) { done([]) }
}

/// Info.plist'dagi UIApplicationSceneManifest shu klassni ochadi
final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private let game = GameController()

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let place = scene as? UIWindowScene else { return }
        let w = UIWindow(windowScene: place)
        w.rootViewController = game
        w.makeKeyAndVisible()
        window = w
    }

    func sceneWillResignActive(_ scene: UIScene) {
        game.run("window.eslat&&eslat()")
        game.backUp()
    }

    func sceneDidBecomeActive(_ scene: UIScene) {
        UNUserNotificationCenter.current().removeAllDeliveredNotifications()
        game.checkPermission()
    }
}

/// Faqat ilova ichidagi fayllar beriladi: toza://oyin/index.html
final class GameFiles: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.bundleURL.appendingPathComponent("oyin")

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let path = url.path.isEmpty || url.path == "/" ? "/index.html" : url.path
        let data = path.contains("..") ? nil : try? Data(contentsOf: root.appendingPathComponent(String(path.dropFirst())))
        let kinds = ["html": "text/html; charset=utf-8", "glb": "model/gltf-binary", "mp3": "audio/mpeg", "js": "text/javascript"]
        let head = ["Content-Type": kinds[(path as NSString).pathExtension] ?? "application/octet-stream", "Content-Length": String(data?.count ?? 0), "Cache-Control": "no-store"]
        guard let answer = HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: head) else { return }
        task.didReceive(answer)
        task.didReceive(data ?? Data())
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class GameController: UIViewController, WKNavigationDelegate, WKScriptMessageHandler {
    private var web: WKWebView!
    private static let home = URL(string: "toza://oyin/index.html")!

    /// Sahifa bilan ko'prik: src/remind.ts (eslatmalar) va src/photo.ts (rasm) shuni ishlatadi. Ilova = "ios" bo'lganda promokod oynasi ko'rsatilmaydi
    private static let bridge = """
    window.Ilova='ios';window.Eslatma=(function(){var q=function(n,b){window.webkit.messageHandlers.oyin.postMessage({n:n,b:b===undefined?null:b})};
    return{ruxsat:false,plan:function(j){q('plan',j)},allowed:function(){return this.ruxsat},ask:function(){q('ask')},rasm:function(j,s){q(s?'ulash':'saqla',j);return true}}})();
    """

    override var prefersStatusBarHidden: Bool { true }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }
    /// Chetdan surish o'yinni yopib yubormaydi: birinchi surish o'yinga, ikkinchisi telefonga tegishli
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }

    override func loadView() {
        let c = WKWebViewConfiguration()
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        c.setURLSchemeHandler(GameFiles(), forURLScheme: "toza")
        c.userContentController.addUserScript(WKUserScript(source: Self.bridge + restoring(), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        c.userContentController.add(self, name: "oyin")
        web = WKWebView(frame: .zero, configuration: c)
        web.navigationDelegate = self
        web.isOpaque = false
        web.backgroundColor = UIColor(red: 0.37, green: 0.62, blue: 0.25, alpha: 1)
        web.scrollView.isScrollEnabled = false
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        view = web
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        web.load(URLRequest(url: Self.home))
    }

    func run(_ js: String) { web?.evaluateJavaScript(js, completionHandler: nil) }

    // MARK: Zaxira nusxa. Telefon sahifa xotirasini tozalab yuborsa ham, ferma yo'qolmaydi

    private static let spare: URL = {
        let d = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d.appendingPathComponent("saqlov.json")
    }()

    func backUp() {
        web?.evaluateJavaScript("JSON.stringify(Object.assign({},localStorage))") { v, _ in
            guard let s = v as? String, s.count > 2 else { return }
            try? s.write(to: Self.spare, atomically: true, encoding: .utf8)
        }
    }

    /// Faqat ilova ochilgandagi birinchi yuklashda va xotira bo'm-bo'sh bo'lsa qaytariladi
    private func restoring() -> String {
        guard let d = try? Data(contentsOf: Self.spare), !d.isEmpty else { return "" }
        return "try{if(!sessionStorage.getItem('zaxira')){sessionStorage.setItem('zaxira','1');if(!localStorage.length){var z=JSON.parse(atob('\(d.base64EncodedString())').replace(/[\\x80-\\xff]+/g,function(m){return decodeURIComponent(escape(m))}));for(var k in z)localStorage.setItem(k,z[k])}}}catch(e){}"
    }

    // MARK: WKNavigationDelegate

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let s = action.request.url?.scheme ?? ""
        decisionHandler(["toza", "about", "blob", "data"].contains(s) ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { checkPermission() }

    /// Xotira yetmay sahifa yopilsa, o'yin oxirgi saqlangan joydan qayta ochiladi
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.load(URLRequest(url: Self.home)) }

    // MARK: Ko'prik

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let m = message.body as? [String: Any], let name = m["n"] as? String else { return }
        let body = m["b"] as? String ?? ""
        switch name {
        case "plan": plan(body)
        case "ask": ask()
        case "ulash": share(body)
        case "saqla": keep(body)
        default: break
        }
    }

    func checkPermission() {
        UNUserNotificationCenter.current().getNotificationSettings { s in
            let ok = s.authorizationStatus == .authorized || s.authorizationStatus == .provisional
            DispatchQueue.main.async { self.run("window.Eslatma&&(Eslatma.ruxsat=\(ok));window.eslatmaJavob&&eslatmaJavob()") }
        }
    }

    /// Ruxsat bir marta so'raladi. Oldin rad etilgan bo'lsa, telefon sozlamasi ochiladi
    private func ask() {
        let center = UNUserNotificationCenter.current()
        center.getNotificationSettings { s in
            if s.authorizationStatus == .denied {
                DispatchQueue.main.async { if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) } }
            } else {
                center.requestAuthorization(options: [.alert, .sound]) { _, _ in self.checkPermission() }
            }
        }
    }

    /// [{at, title, text}]: at — millisekund. Eski reja o'chirilib, yangisi qo'yiladi
    private func plan(_ json: String) {
        let center = UNUserNotificationCenter.current()
        center.removeAllPendingNotificationRequests()
        guard let data = json.data(using: .utf8), let list = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] else { return }
        for (i, n) in list.enumerated() {
            guard let at = n["at"] as? Double else { continue }
            let wait = at / 1000 - Date().timeIntervalSince1970
            if wait < 30 { continue }
            let c = UNMutableNotificationContent()
            c.title = n["title"] as? String ?? "Toza ferma"
            c.body = n["text"] as? String ?? ""
            c.sound = .default
            center.add(UNNotificationRequest(identifier: "ferma\(i)", content: c, trigger: UNTimeIntervalNotificationTrigger(timeInterval: wait, repeats: false)))
        }
    }

    private func share(_ base64: String) {
        guard let d = Data(base64Encoded: base64), let image = UIImage(data: d) else { return }
        let sheet = UIActivityViewController(activityItems: [image], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        sheet.popoverPresentationController?.permittedArrowDirections = []
        present(sheet, animated: true)
    }

    private func keep(_ base64: String) {
        guard let d = Data(base64Encoded: base64), let image = UIImage(data: d) else { return }
        UIImageWriteToSavedPhotosAlbum(image, nil, nil, nil)
    }
}
