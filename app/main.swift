import AppKit
import WebKit
import Foundation
import Darwin

struct PetPack {
    let name: String
    let spriteURL: URL
    let cellWidth: CGFloat
    let cellHeight: CGFloat
    let columns: Int
    let rows: Int
}

/// Pick the pet pack: explicit env override, then the user's imported pack,
/// then the demo pack bundled inside the app. Every candidate is a directory
/// holding `pet.json` plus its cropped spritesheet.
func loadPetPack() -> PetPack? {
    let env = ProcessInfo.processInfo.environment
    var candidates: [URL] = []
    if let override = env["TASK_PET_PACK"], !override.isEmpty {
        candidates.append(URL(fileURLWithPath: override, isDirectory: true))
    }
    candidates.append(URL(fileURLWithPath: (NSHomeDirectory() as NSString).appendingPathComponent(".dsh/data/task-pet/pack"), isDirectory: true))
    if let bundled = Bundle.main.resourceURL?.appendingPathComponent("pack", isDirectory: true) {
        candidates.append(bundled)
    }
    for dir in candidates {
        guard let data = try? Data(contentsOf: dir.appendingPathComponent("pet.json")),
              let object = try? JSONSerialization.jsonObject(with: data),
              let dict = object as? [String: Any] else { continue }
        let spriteName = dict["sprite"] as? String ?? "sprite.png"
        let spriteURL = dir.appendingPathComponent(spriteName)
        guard FileManager.default.fileExists(atPath: spriteURL.path) else { continue }
        let cellWidth = CGFloat((dict["cellWidth"] as? NSNumber)?.doubleValue ?? 156)
        let cellHeight = CGFloat((dict["cellHeight"] as? NSNumber)?.doubleValue ?? 202)
        let columns = (dict["columns"] as? NSNumber)?.intValue ?? 8
        let rows = (dict["rows"] as? NSNumber)?.intValue ?? 9
        let name = dict["displayName"] as? String ?? "Task Pet"
        return PetPack(name: name, spriteURL: spriteURL, cellWidth: cellWidth, cellHeight: cellHeight, columns: columns, rows: rows)
    }
    return nil
}

func jsonString(_ object: Any) -> String? {
    guard let data = try? JSONSerialization.data(withJSONObject: object),
          let json = String(data: data, encoding: .utf8) else { return nil }
    return json
}

let environment = ProcessInfo.processInfo.environment
let statePath = environment["TASK_PET_STATE"]
    ?? ((NSHomeDirectory() as NSString).appendingPathComponent(".dsh/data/task-pet/state.json"))
let stateURL = URL(fileURLWithPath: statePath)
let stateDirectory = stateURL.deletingLastPathComponent()

try? FileManager.default.createDirectory(at: stateDirectory, withIntermediateDirectories: true)

// Only one pet window per login session. A reloaded DSH plugin can briefly
// overlap with the previous child process.
let lockURL = stateDirectory.appendingPathComponent("pet.lock")
let lockFD = Darwin.open(lockURL.path, O_CREAT | O_RDWR, S_IRUSR | S_IWUSR)
if lockFD < 0 || flock(lockFD, LOCK_EX | LOCK_NB) != 0 {
    exit(0)
}

final class PetPanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

final class BubblePanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

final class PetHitView: NSView {
    var onDragStart: ((NSEvent) -> Void)?
    var onDragMove: ((NSEvent) -> Void)?
    var onDragEnd: (() -> Void)?
    var onScale: ((CGFloat) -> Void)?
    var onMenu: ((NSEvent) -> Void)?

    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
    override var mouseDownCanMoveWindow: Bool { false }

    override func mouseDown(with event: NSEvent) {
        onDragStart?(event)
    }

    override func mouseDragged(with event: NSEvent) {
        onDragMove?(event)
    }

    override func mouseUp(with event: NSEvent) {
        onDragEnd?()
    }

    override func rightMouseDown(with event: NSEvent) {
        onMenu?(event)
    }

    override func scrollWheel(with event: NSEvent) {
        if event.modifierFlags.contains(.option) || event.modifierFlags.contains(.command) {
            onScale?(event.scrollingDeltaY)
        } else {
            super.scrollWheel(with: event)
        }
    }

    override func magnify(with event: NSEvent) {
        onScale?(event.magnification * 100)
    }

    override func resetCursorRects() {
        discardCursorRects()
        addCursorRect(bounds, cursor: .openHand)
    }
}

final class PetAppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate {
    private let defaults = UserDefaults.standard
    private var baseWidth: CGFloat = 156
    private var baseHeight: CGFloat = 202
    private var pack: PetPack?
    private let minimumScale: CGFloat = 0.4
    private let maximumScale: CGFloat = 1.5
    private let defaultScale: CGFloat = 0.75
    private let bubbleWindowSize = NSSize(width: 300, height: 160)

    private var petWindow: PetPanel!
    private var bubbleWindow: BubblePanel!
    private var petWebView: WKWebView!
    private var bubbleWebView: WKWebView!
    private var hitView: PetHitView!
    private var petReady = false
    private var bubbleReady = false
    private var scale: CGFloat = 0.75
    private var stateTimer: Timer?
    private var parentTimer: Timer?
    private var firstStateCheck = true
    private var lastStateKey = ""
    private var dragStartMouse: NSPoint?
    private var dragStartOrigin: NSPoint?
    private var dragLastMouse: NSPoint?
    private var dragLastTime: TimeInterval?
    private var dragDirection: String?
    private let parentPID: Int32? = environment["TASK_PET_PARENT_PID"].flatMap { Int32($0) }

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.accessory)
        pack = loadPetPack()
        if let pack {
            baseWidth = pack.cellWidth
            baseHeight = pack.cellHeight
        }
        loadPreferences()
        configureWindows()
        configureWebViews()
        startTimers()
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(screenParametersChanged),
            name: NSApplication.didChangeScreenParametersNotification,
            object: nil
        )
    }

    func applicationWillTerminate(_ notification: Notification) {
        stateTimer?.invalidate()
        parentTimer?.invalidate()
    }

    private func loadPreferences() {
        let storedScale = defaults.double(forKey: "pet.scale")
        scale = clampScale(storedScale > 0 ? CGFloat(storedScale) : defaultScale)
    }

    private func clampScale(_ value: CGFloat) -> CGFloat {
        min(max(value, minimumScale), maximumScale)
    }

    private func petSize() -> NSSize {
        NSSize(width: baseWidth * scale, height: baseHeight * scale)
    }

    private func configureWindows() {
        let size = petSize()
        petWindow = PetPanel(
            contentRect: NSRect(origin: .zero, size: size),
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        petWindow.level = .floating
        petWindow.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        petWindow.isOpaque = false
        petWindow.backgroundColor = .clear
        petWindow.hasShadow = false
        petWindow.isMovable = false
        petWindow.isMovableByWindowBackground = false
        petWindow.ignoresMouseEvents = false
        petWindow.hidesOnDeactivate = false
        petWindow.isReleasedWhenClosed = false

        bubbleWindow = BubblePanel(
            contentRect: NSRect(origin: .zero, size: bubbleWindowSize),
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        bubbleWindow.level = .floating
        bubbleWindow.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        bubbleWindow.isOpaque = false
        bubbleWindow.backgroundColor = .clear
        bubbleWindow.hasShadow = false
        bubbleWindow.isMovable = false
        bubbleWindow.isMovableByWindowBackground = false
        bubbleWindow.ignoresMouseEvents = true
        bubbleWindow.hidesOnDeactivate = false
        bubbleWindow.isReleasedWhenClosed = false

        restorePetFrame()
    }

    private func restorePetFrame() {
        let size = petSize()
        let screen = NSScreen.main ?? NSScreen.screens.first
        let visible = screen?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)

        var origin: NSPoint
        if defaults.object(forKey: "pet.x") != nil, defaults.object(forKey: "pet.y") != nil {
            origin = NSPoint(
                x: CGFloat(defaults.double(forKey: "pet.x")),
                y: CGFloat(defaults.double(forKey: "pet.y"))
            )
        } else {
            origin = NSPoint(
                x: visible.maxX - size.width - 18,
                y: visible.minY + 18
            )
        }

        let frame = clampedFrame(NSRect(origin: origin, size: size), on: screen)
        petWindow.setFrame(frame, display: true)
        positionBubble()
    }

    private func clampedFrame(_ frame: NSRect, on preferred: NSScreen?) -> NSRect {
        let screen = preferred ?? NSScreen.main ?? NSScreen.screens.first
        let visible = screen?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)
        var origin = frame.origin
        origin.x = min(max(origin.x, visible.minX), max(visible.minX, visible.maxX - frame.width))
        origin.y = min(max(origin.y, visible.minY), max(visible.minY, visible.maxY - frame.height))
        return NSRect(origin: origin, size: frame.size)
    }

    private func screen(containing point: NSPoint) -> NSScreen? {
        NSScreen.screens.first(where: { NSMouseInRect(point, $0.frame, false) })
            ?? NSScreen.main
            ?? NSScreen.screens.first
    }

    private func configureWebViews() {
        let petConfiguration = WKWebViewConfiguration()
        petConfiguration.websiteDataStore = .nonPersistent()
        petConfiguration.defaultWebpagePreferences.allowsContentJavaScript = true

        petWebView = WKWebView(frame: NSRect(origin: .zero, size: petSize()), configuration: petConfiguration)
        petWebView.autoresizingMask = [.width, .height]
        petWebView.navigationDelegate = self
        petWebView.wantsLayer = true
        petWebView.layer?.backgroundColor = NSColor.clear.cgColor
        petWebView.underPageBackgroundColor = .clear
        petWebView.setValue(false, forKey: "drawsBackground")

        hitView = PetHitView(frame: NSRect(origin: .zero, size: petSize()))
        hitView.autoresizingMask = [.width, .height]
        hitView.wantsLayer = true
        hitView.layer?.backgroundColor = NSColor.clear.cgColor
        hitView.toolTip = "拖动移动 · ⌥/⌘ + 滚轮缩放 · 右键调整大小"
        hitView.onDragStart = { [weak self] event in
            self?.beginDrag(event)
        }
        hitView.onDragMove = { [weak self] event in
            self?.continueDrag(event)
        }
        hitView.onDragEnd = { [weak self] in
            self?.endDrag()
        }
        hitView.onScale = { [weak self] delta in
            self?.adjustScale(by: delta)
        }
        hitView.onMenu = { [weak self] event in
            self?.showContextMenu(event)
        }

        let container = NSView(frame: NSRect(origin: .zero, size: petSize()))
        container.wantsLayer = true
        container.layer?.backgroundColor = NSColor.clear.cgColor
        container.addSubview(petWebView)
        container.addSubview(hitView)
        petWindow.contentView = container

        let bubbleConfiguration = WKWebViewConfiguration()
        bubbleConfiguration.websiteDataStore = .nonPersistent()
        bubbleConfiguration.defaultWebpagePreferences.allowsContentJavaScript = true
        bubbleWebView = WKWebView(frame: NSRect(origin: .zero, size: bubbleWindowSize), configuration: bubbleConfiguration)
        bubbleWebView.autoresizingMask = [.width, .height]
        bubbleWebView.navigationDelegate = self
        bubbleWebView.wantsLayer = true
        bubbleWebView.layer?.backgroundColor = NSColor.clear.cgColor
        bubbleWebView.underPageBackgroundColor = .clear
        bubbleWebView.setValue(false, forKey: "drawsBackground")
        bubbleWindow.contentView = bubbleWebView

        loadPage(named: "pet", into: petWebView)
        loadPage(named: "bubble", into: bubbleWebView)
    }

    private func loadPage(named name: String, into webView: WKWebView) {
        guard let htmlURL = Bundle.main.url(forResource: name, withExtension: "html", subdirectory: "web") else {
            return
        }
        webView.loadFileURL(htmlURL, allowingReadAccessTo: htmlURL.deletingLastPathComponent())
    }

    private func startTimers() {
        stateTimer = Timer.scheduledTimer(withTimeInterval: 0.25, repeats: true) { [weak self] _ in
            self?.readAndApplyState()
        }
        parentTimer = Timer.scheduledTimer(withTimeInterval: 2.0, repeats: true) { [weak self] _ in
            self?.checkParent()
        }
    }

    @objc private func screenParametersChanged() {
        let clamped = clampedFrame(petWindow.frame, on: petWindow.screen ?? NSScreen.main)
        petWindow.setFrame(clamped, display: true)
        positionBubble()
    }

    private func checkParent() {
        guard let parentPID, parentPID > 0 else { return }
        if Darwin.kill(parentPID, 0) != 0 {
            NSApp.terminate(nil)
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if webView === petWebView {
            petReady = true
        } else if webView === bubbleWebView {
            bubbleReady = true
        }
        guard petReady, bubbleReady else { return }

        if let pack, let data = try? Data(contentsOf: pack.spriteURL) {
            let payload: [String: Any] = [
                "dataUrl": "data:image/png;base64,\(data.base64EncodedString())",
                "columns": pack.columns,
                "rows": pack.rows,
            ]
            if let json = jsonString(payload) {
                petWebView.evaluateJavaScript("window.petSetSprite(\(json));", completionHandler: nil)
            }
        }
        positionBubble()
        readAndApplyState(force: true)
        bubbleWindow.orderFrontRegardless()
        petWindow.orderFrontRegardless()
    }

    private func readState() -> [String: Any]? {
        guard let data = try? Data(contentsOf: stateURL),
              let object = try? JSONSerialization.jsonObject(with: data),
              let dictionary = object as? [String: Any] else {
            return nil
        }
        return dictionary
    }

    private func readAndApplyState(force: Bool = false) {
        guard petReady, bubbleReady else { return }
        let dictionary = readState()
        let rawState = dictionary?["state"] as? String ?? "idle"
        let updatedAt = (dictionary?["updatedAt"] as? NSNumber)?.doubleValue ?? 0
        let key = "\(rawState):\(updatedAt)"
        if !force && key == lastStateKey {
            return
        }

        var state = rawState
        if firstStateCheck {
            firstStateCheck = false
            if rawState == "completed" {
                let age = Date().timeIntervalSince1970 * 1000 - updatedAt
                if age > 60_000 {
                    state = "idle"
                }
            }
        }

        lastStateKey = key
        pushState(
            state: state,
            summary: dictionary?["summary"] as? String ?? "",
            title: dictionary?["title"] as? String ?? ""
        )
    }

    private func pushState(state: String, summary: String, title: String) {
        let payload: [String: Any] = [
            "state": state,
            "summary": summary,
            "title": title,
        ]
        guard let data = try? JSONSerialization.data(withJSONObject: payload),
              let json = String(data: data, encoding: .utf8) else {
            return
        }
        petWebView.evaluateJavaScript("window.petSetState(\(json));", completionHandler: nil)
        bubbleWebView.evaluateJavaScript("window.petSetBubble(\(json));", completionHandler: nil)
    }

    private func positionBubble() {
        guard petWindow != nil, bubbleWindow != nil else { return }
        let pet = petWindow.frame
        let bubbleSize = bubbleWindow.frame.size
        let screen = petWindow.screen ?? NSScreen.main ?? NSScreen.screens.first
        let visible = screen?.visibleFrame ?? NSRect(x: 0, y: 0, width: 1440, height: 900)

        var x = pet.maxX - bubbleSize.width + 6
        var y = pet.maxY + 8

        if y + bubbleSize.height > visible.maxY {
            y = pet.minY - bubbleSize.height - 8
        }
        x = min(max(x, visible.minX), max(visible.minX, visible.maxX - bubbleSize.width))
        y = min(max(y, visible.minY), max(visible.minY, visible.maxY - bubbleSize.height))
        bubbleWindow.setFrameOrigin(NSPoint(x: x, y: y))
    }

    private func beginDrag(_ event: NSEvent) {
        let mouse = NSEvent.mouseLocation
        dragStartMouse = mouse
        dragStartOrigin = petWindow.frame.origin
        dragLastMouse = mouse
        dragLastTime = ProcessInfo.processInfo.systemUptime
        dragDirection = nil
    }

    private func continueDrag(_ event: NSEvent) {
        guard let startMouse = dragStartMouse, let startOrigin = dragStartOrigin else { return }
        let mouse = NSEvent.mouseLocation
        let origin = NSPoint(
            x: startOrigin.x + mouse.x - startMouse.x,
            y: startOrigin.y + mouse.y - startMouse.y
        )
        let screen = screen(containing: mouse)
        let frame = clampedFrame(NSRect(origin: origin, size: petWindow.frame.size), on: screen)
        petWindow.setFrameOrigin(frame.origin)
        positionBubble()
        updateDragAnimation(mouse: mouse)
    }

    private func updateDragAnimation(mouse: NSPoint) {
        let now = ProcessInfo.processInfo.systemUptime
        defer {
            dragLastMouse = mouse
            dragLastTime = now
        }
        guard let lastMouse = dragLastMouse, let lastTime = dragLastTime else { return }
        let dt = max(now - lastTime, 0.001)
        let vx = (mouse.x - lastMouse.x) / dt
        let vy = (mouse.y - lastMouse.y) / dt

        var next: String?
        if vy > 120, vy >= abs(vx) * 0.7 {
            next = "up"
        } else if vx > 80 {
            next = "right"
        } else if vx < -80 {
            next = "left"
        } else if vy < -80 {
            next = "down"
        }
        if dragDirection == nil {
            next = next ?? "busy"
        }
        guard let next, next != dragDirection else { return }
        dragDirection = next
        pushDrag(next)
    }

    private func pushDrag(_ direction: String?) {
        guard petReady else { return }
        let payload: [String: Any] = ["direction": direction ?? NSNull()]
        guard let data = try? JSONSerialization.data(withJSONObject: payload),
              let json = String(data: data, encoding: .utf8) else {
            return
        }
        petWebView.evaluateJavaScript("window.petSetDrag(\(json));", completionHandler: nil)
    }

    private func endDrag() {
        dragStartMouse = nil
        dragStartOrigin = nil
        dragLastMouse = nil
        dragLastTime = nil
        dragDirection = nil
        pushDrag(nil)
        savePosition()
    }

    private func savePosition() {
        guard petWindow != nil else { return }
        defaults.set(Double(petWindow.frame.origin.x), forKey: "pet.x")
        defaults.set(Double(petWindow.frame.origin.y), forKey: "pet.y")
        defaults.set(Double(scale), forKey: "pet.scale")
    }

    private func adjustScale(by delta: CGFloat) {
        guard abs(delta) > 0.0001 else { return }
        let factor = CGFloat(pow(1.005, Double(delta)))
        setScale(scale * factor)
    }

    private func setScale(_ newScale: CGFloat) {
        let clamped = clampScale(newScale)
        guard abs(clamped - scale) > 0.0005 else { return }
        let old = petWindow.frame
        let size = NSSize(width: baseWidth * clamped, height: baseHeight * clamped)
        let origin = NSPoint(x: old.maxX - size.width, y: old.minY)
        scale = clamped
        let frame = clampedFrame(NSRect(origin: origin, size: size), on: petWindow.screen)
        petWindow.setFrame(frame, display: true)
        positionBubble()
        defaults.set(Double(scale), forKey: "pet.scale")
        defaults.set(Double(frame.origin.x), forKey: "pet.x")
        defaults.set(Double(frame.origin.y), forKey: "pet.y")
    }

    private func showContextMenu(_ event: NSEvent) {
        let menu = NSMenu()

        let title = NSMenuItem(title: pack.map { "\($0.name) 桌宠" } ?? "Task Pet", action: nil, keyEquivalent: "")
        title.isEnabled = false
        menu.addItem(title)

        let hint = NSMenuItem(title: "拖动移动 · ⌥/⌘ + 滚轮缩放", action: nil, keyEquivalent: "")
        hint.isEnabled = false
        menu.addItem(hint)
        menu.addItem(NSMenuItem.separator())

        let sizeItem = NSMenuItem(title: "大小", action: nil, keyEquivalent: "")
        let sizeMenu = NSMenu()
        for percent in [50, 60, 75, 100, 125, 150] {
            let item = NSMenuItem(
                title: "\(percent)%",
                action: #selector(selectScale(_:)),
                keyEquivalent: ""
            )
            item.target = self
            item.representedObject = NSNumber(value: Double(percent) / 100.0)
            if abs(scale - CGFloat(percent) / 100.0) < 0.01 {
                item.state = .on
            }
            sizeMenu.addItem(item)
        }
        sizeMenu.addItem(NSMenuItem.separator())
        let customHint = NSMenuItem(title: "按住 ⌥ 或 ⌘ 滚动滚轮可连续缩放", action: nil, keyEquivalent: "")
        customHint.isEnabled = false
        sizeMenu.addItem(customHint)
        sizeItem.submenu = sizeMenu
        menu.addItem(sizeItem)

        let resetItem = NSMenuItem(title: "重置位置和大小", action: #selector(resetPet(_:)), keyEquivalent: "")
        resetItem.target = self
        menu.addItem(resetItem)

        NSMenu.popUpContextMenu(menu, with: event, for: hitView)
    }

    @objc private func selectScale(_ sender: NSMenuItem) {
        guard let value = sender.representedObject as? NSNumber else { return }
        setScale(CGFloat(value.doubleValue))
    }

    @objc private func resetPet(_ sender: Any?) {
        scale = defaultScale
        defaults.set(Double(scale), forKey: "pet.scale")
        defaults.removeObject(forKey: "pet.x")
        defaults.removeObject(forKey: "pet.y")
        restorePetFrame()
        savePosition()
    }
}

let app = NSApplication.shared
let delegate = PetAppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
