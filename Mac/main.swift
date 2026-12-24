import AppKit
import WebKit

@MainActor
final class GameApp: NSObject, NSApplicationDelegate, WKNavigationDelegate, NSWindowDelegate {
    private var window: NSWindow!
    private var game: WKWebView!
    func applicationDidFinishLaunching(_ note: Notification) {
        let app = NSApplication.shared
        let menu = NSMenu()
        let appMenu = NSMenu()
        appMenu.addItem(withTitle:"About Fist of the Abyss",action:#selector(NSApplication.orderFrontStandardAboutPanel(_:)),keyEquivalent:"")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle:"Hide Fist of the Abyss",action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        appMenu.addItem(withTitle:"Quit Fist of the Abyss",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let appRoot = NSMenuItem()
        menu.addItem(appRoot)
        appRoot.submenu = appMenu
        let play = NSMenu(title:"Game")
        let pause = play.addItem(withTitle:"Pause / Resume",action:#selector(togglePause),keyEquivalent:"p")
        pause.target = self
        let home = play.addItem(withTitle:"Home",action:#selector(showHome),keyEquivalent:"m")
        home.keyEquivalentModifierMask = [.command,.shift]
        home.target = self
        play.addItem(.separator())
        let screen = play.addItem(withTitle:"Toggle Full Screen",action:#selector(NSWindow.toggleFullScreen(_:)),keyEquivalent:"f")
        screen.keyEquivalentModifierMask = [.command,.control]
        play.addItem(withTitle:"Close",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        let playRoot = NSMenuItem()
        menu.addItem(playRoot)
        playRoot.submenu = play
        app.mainMenu = menu
        let visible = NSScreen.main?.visibleFrame.size ?? NSSize(width:1280,height:800)
        let width = min(1280,visible.width*0.93,(visible.height-48)*1.667)
        let rect=NSRect(x:0,y:0,width:width,height:width*0.60)
        window = NSWindow(contentRect:rect,styleMask:[.titled,.closable,.miniaturizable,.resizable],
                          backing:.buffered,defer:false)
        window.isReleasedWhenClosed=false
        window.title="Fist of the Abyss"
        window.delegate=self
        window.contentMinSize=NSSize(width:640,height:384)
        window.collectionBehavior = .fullScreenPrimary
        window.appearance = NSAppearance(named:.darkAqua)
        window.backgroundColor = NSColor(calibratedRed:0.027,green:0.024,blue:0.086,alpha:1)
        let path = Bundle.main.resourceURL!.appendingPathComponent("Game", isDirectory:true)
        game = makeGameView(in:path,config:WKWebViewConfiguration())
        game.navigationDelegate = self
        game.frame = rect
        game.autoresizingMask = [.width,.height]
        window.contentView = game
        window.center()
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(game)
        app.activate(ignoringOtherApps:true)
    }
    @objc private func togglePause() {
        game.evaluateJavaScript("if(!document.querySelector('dialog[open]'))pause()", completionHandler:nil)
    }
    @objc private func showHome() {
        game.evaluateJavaScript("if(!document.querySelector('dialog[open]')){if(mode==='fight')pause();goHome()}", completionHandler:nil)
    }
    func applicationWillResignActive(_ notification: Notification) {
        game?.evaluateJavaScript("window.dispatchEvent(new Event('blur'))", completionHandler:nil)
    }
    func windowWillMiniaturize(_ notification: Notification) { applicationWillResignActive(notification) }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication) -> Bool { true }
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView) {
        webView.load(URLRequest(url:GameFiles.entry))
    }
}

let application=NSApplication.shared
let delegate=MainActor.assumeIsolated { GameApp() }
application.delegate=delegate
application.setActivationPolicy(.regular)
application.run()
