import Foundation
import WebKit

// Keep the game and sprite sheets on the same local origin, so canvas
// pixel reads work without granting WebKit general access to local files.
final class GameFiles: NSObject, WKURLSchemeHandler {
    static let entry = URL(string: "abyss://local/index.html")!
    private let directory: URL
    init(_ directory: URL) { self.directory = directory }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {}
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.host == "local",
              url.path == "/" + url.lastPathComponent,
              let type = ["html":"text/html; charset=utf-8", "png":"image/png", "webp":"image/webp"][url.pathExtension],
              let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: nil,
                    headerFields: ["Content-Type":type, "Cache-Control":"no-store"]) else {
            task.didFailWithError(URLError(.badURL))
            return
        }
        do {
            let file = directory.appendingPathComponent(url.lastPathComponent)
            let bytes = try Data(contentsOf: file, options: .mappedIfSafe)
            task.didReceive(response)
            task.didReceive(bytes)
            task.didFinish()
        } catch { task.didFailWithError(error) }
    }
}

@MainActor
func makeGameView(in directory: URL, config: WKWebViewConfiguration) -> WKWebView {
    config.setURLSchemeHandler(GameFiles(directory), forURLScheme: GameFiles.entry.scheme!)
    config.preferences.javaScriptCanOpenWindowsAutomatically = false
    let view = WKWebView(frame:.zero, configuration:config)
    view.allowsBackForwardNavigationGestures = false
    view.load(URLRequest(url:GameFiles.entry))
    return view
}
