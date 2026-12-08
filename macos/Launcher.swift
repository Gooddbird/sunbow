import AppKit
import Foundation

private enum RunMode: String {
    case start
    case preview

    var startupTitle: String {
        switch self {
        case .start: return "正在启动 Sunbow"
        case .preview: return "正在打开独立预览"
        }
    }

    var activeTitle: String {
        switch self {
        case .start: return "Sunbow 运行中"
        case .preview: return "独立预览运行中"
        }
    }

    var liveBadge: String {
        switch self {
        case .start: return "LIVE"
        case .preview: return "PREVIEW"
        }
    }
}

private final class RuntimeSession {
    let mode: RunMode
    let process = Process()
    let output = Pipe()
    var bufferedOutput = Data()
    var latestLine: String?
    var reachedEOF = false
    var exitStatus: Int32?
    var stopping = false
    var mounted = false

    init(mode: RunMode) {
        self.mode = mode
    }
}

private final class CosmicBackdropView: NSView {
    override func draw(_ dirtyRect: NSRect) {
        super.draw(dirtyRect)
        guard let ctx = NSGraphicsContext.current?.cgContext else { return }
        let cs = CGColorSpaceCreateDeviceRGB()

        let base = CGGradient(
            colorsSpace: cs,
            colors: [
                NSColor(red: 0.985, green: 0.990, blue: 0.998, alpha: 1).cgColor,
                NSColor(red: 0.955, green: 0.969, blue: 0.992, alpha: 1).cgColor,
                NSColor(red: 0.996, green: 0.976, blue: 0.953, alpha: 1).cgColor,
            ] as CFArray,
            locations: [0, 0.55, 1]
        )!
        ctx.drawLinearGradient(
            base,
            start: CGPoint(x: 0, y: bounds.height),
            end: CGPoint(x: bounds.width, y: 0),
            options: []
        )

        let cyanGlow = CGGradient(
            colorsSpace: cs,
            colors: [
                NSColor(red: 0.22, green: 0.74, blue: 0.97, alpha: 0.14).cgColor,
                NSColor(red: 0.22, green: 0.74, blue: 0.97, alpha: 0.0).cgColor,
            ] as CFArray,
            locations: [0, 1]
        )!
        ctx.drawRadialGradient(
            cyanGlow,
            startCenter: CGPoint(x: bounds.width * 0.88, y: bounds.height * 0.92),
            startRadius: 0,
            endCenter: CGPoint(x: bounds.width * 0.88, y: bounds.height * 0.92),
            endRadius: 240,
            options: []
        )

        let violetGlow = CGGradient(
            colorsSpace: cs,
            colors: [
                NSColor(red: 0.98, green: 0.65, blue: 0.35, alpha: 0.12).cgColor,
                NSColor(red: 0.98, green: 0.65, blue: 0.35, alpha: 0.0).cgColor,
            ] as CFArray,
            locations: [0, 1]
        )!
        ctx.drawRadialGradient(
            violetGlow,
            startCenter: CGPoint(x: bounds.width * 0.12, y: bounds.height * 0.10),
            startRadius: 0,
            endCenter: CGPoint(x: bounds.width * 0.12, y: bounds.height * 0.10),
            endRadius: 230,
            options: []
        )
    }
}

private final class ArclightEmblemView: NSView {
    override func draw(_ dirtyRect: NSRect) {
        super.draw(dirtyRect)
        guard let ctx = NSGraphicsContext.current?.cgContext else { return }
        let s = min(bounds.width, bounds.height)
        let rect = CGRect(x: (bounds.width - s) / 2, y: (bounds.height - s) / 2, width: s, height: s)
        let tile = CGPath(roundedRect: rect.insetBy(dx: 1, dy: 1), cornerWidth: s * 0.24, cornerHeight: s * 0.24, transform: nil)
        let cs = CGColorSpaceCreateDeviceRGB()

        ctx.saveGState()
        ctx.addPath(tile)
        ctx.clip()

        let bg = CGGradient(
            colorsSpace: cs,
            colors: [
                NSColor(red: 0.09, green: 0.13, blue: 0.24, alpha: 1).cgColor,
                NSColor(red: 0.07, green: 0.05, blue: 0.16, alpha: 1).cgColor,
            ] as CFArray,
            locations: [0, 1]
        )!
        ctx.drawLinearGradient(bg, start: CGPoint(x: 0, y: s), end: CGPoint(x: s, y: 0), options: [])

        // Luminous arc stroke
        ctx.saveGState()
        let arc = CGMutablePath()
        arc.move(to: CGPoint(x: rect.minX + s * 0.24, y: rect.minY + s * 0.26))
        arc.addCurve(
            to: CGPoint(x: rect.minX + s * 0.74, y: rect.minY + s * 0.74),
            control1: CGPoint(x: rect.minX + s * 0.22, y: rect.minY + s * 0.64),
            control2: CGPoint(x: rect.minX + s * 0.46, y: rect.minY + s * 0.80)
        )
        ctx.setShadow(offset: .zero, blur: 6, color: NSColor(red: 0.22, green: 0.74, blue: 0.97, alpha: 0.85).cgColor)
        ctx.addPath(arc)
        ctx.setStrokeColor(NSColor(red: 0.38, green: 0.86, blue: 1.0, alpha: 1).cgColor)
        ctx.setLineWidth(s * 0.10)
        ctx.setLineCap(.round)
        ctx.strokePath()
        ctx.restoreGState()

        // 4-point starburst at arc apex
        let cx = rect.minX + s * 0.72
        let cy = rect.minY + s * 0.72
        let star = CGMutablePath()
        for i in 0..<8 {
            let angle = CGFloat(i) * .pi / 4
            let r = (i % 2 == 0) ? s * 0.18 : s * 0.05
            let p = CGPoint(x: cx + cos(angle) * r, y: cy + sin(angle) * r)
            if i == 0 { star.move(to: p) } else { star.addLine(to: p) }
        }
        star.closeSubpath()
        ctx.addPath(star)
        ctx.setFillColor(NSColor.white.cgColor)
        ctx.fillPath()
        ctx.restoreGState()

        ctx.addPath(tile)
        ctx.setStrokeColor(NSColor(red: 0.49, green: 0.83, blue: 0.99, alpha: 0.42).cgColor)
        ctx.setLineWidth(1.2)
        ctx.strokePath()
    }
}

private struct UpdateManifest: Decodable {
    let version: String
    let notes: String?
    let downloadUrl: String?
    let repoUrl: String?
}

private final class ArclightLauncher: NSObject, NSApplicationDelegate {
    private var window: NSWindow!
    private var startButton: NSButton!
    private var previewButton: NSButton!
    private var stopButton: NSButton!
    private var updateButton: NSButton!
    private var autoApplyCheckbox: NSButton!
    private var statusDot: NSView!
    private var statusTitle: NSTextField!
    private var statusDetail: NSTextField!
    private var statusBadge: NSTextField!
    private var session: RuntimeSession?
    private var quitting = false
    private var pendingUpdate: UpdateManifest?
    private var checkingUpdate = false
    private var updatingApp = false
    private let daemonLabel = "com.sunbow.codex.daemon"
    private let legacyDaemonLabel = "com.arclight.codex.daemon"

    func applicationDidFinishLaunching(_ notification: Notification) {
        configureApplicationMenu()
        configureWindow()
        if ProcessInfo.processInfo.arguments.contains("--enable-daemon") {
            _ = enableDaemon()
        }
        refreshDaemonStatus()
        showWindow()
        updateButtons()

        if ProcessInfo.processInfo.arguments.contains("--preview") {
            DispatchQueue.main.async { [weak self] in self?.run(.preview) }
        }
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        showWindow()
        return true
    }

    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        guard let session else { return .terminateNow }
        quitting = true
        stop(session)
        return .terminateLater
    }

    private func configureApplicationMenu() {
        let menu = NSMenu()
        let applicationMenu = NSMenu(title: "Sunbow")
        applicationMenu.addItem(withTitle: "退出 Sunbow", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        let root = NSMenuItem()
        root.submenu = applicationMenu
        menu.addItem(root)
        NSApp.mainMenu = menu
    }

    private func makePill(_ text: String, tint: NSColor) -> NSView {
        let box = NSBox()
        box.boxType = .custom
        box.borderWidth = 1
        box.cornerRadius = 7
        box.fillColor = tint.withAlphaComponent(0.11)
        box.borderColor = tint.withAlphaComponent(0.24)
        box.contentViewMargins = NSSize(width: 9, height: 4)
        box.translatesAutoresizingMaskIntoConstraints = false
        box.setContentHuggingPriority(.required, for: .horizontal)
        box.setContentCompressionResistancePriority(.required, for: .vertical)
        box.setContentCompressionResistancePriority(.required, for: .horizontal)
        let label = NSTextField(labelWithString: text)
        label.font = .systemFont(ofSize: 11, weight: .semibold)
        label.textColor = tint.blended(withFraction: 0.30, of: .black) ?? tint
        box.contentView = label
        return box
    }

    private func configureWindow() {
        window = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 500, height: 392),
            styleMask: [.titled, .closable, .miniaturizable, .fullSizeContentView],
            backing: .buffered,
            defer: false
        )
        window.title = "Sunbow"
        window.titleVisibility = .hidden
        window.titlebarAppearsTransparent = true
        window.isMovableByWindowBackground = true
        window.isReleasedWhenClosed = false
        window.appearance = NSAppearance(named: .aqua)

        let content = CosmicBackdropView()
        window.contentView = content

        let column = NSStackView()
        column.orientation = .vertical
        column.alignment = .leading
        column.spacing = 14
        column.translatesAutoresizingMaskIntoConstraints = false
        content.addSubview(column)

        // Hero Header
        let emblem = NSImageView(image: NSApp.applicationIconImage)
        emblem.imageScaling = .scaleProportionallyUpOrDown
        emblem.translatesAutoresizingMaskIntoConstraints = false
        emblem.widthAnchor.constraint(equalToConstant: 50).isActive = true
        emblem.heightAnchor.constraint(equalToConstant: 50).isActive = true

        let titleLabel = NSTextField(labelWithString: "Sunbow")
        titleLabel.font = .systemFont(ofSize: 22, weight: .bold)
        titleLabel.textColor = NSColor(red: 0.10, green: 0.12, blue: 0.17, alpha: 1)

        let versionPill = makePill("v\(currentVersion())", tint: NSColor(red: 0.96, green: 0.56, blue: 0.08, alpha: 1))
        let titleRow = NSStackView(views: [titleLabel, versionPill])
        titleRow.alignment = .centerY
        titleRow.spacing = 8

        let subtitle = NSTextField(labelWithString: "主题矩阵 · 氛围粒子 · 像素桌宠")
        subtitle.font = .systemFont(ofSize: 12, weight: .regular)
        subtitle.textColor = NSColor(red: 0.36, green: 0.41, blue: 0.49, alpha: 1)

        let titleStack = NSStackView(views: [titleRow, subtitle])
        titleStack.orientation = .vertical
        titleStack.alignment = .leading
        titleStack.spacing = 4

        let heroSpacer = NSView()
        heroSpacer.setContentHuggingPriority(.defaultLow, for: .horizontal)
        updateButton = makeButton("检查更新", action: #selector(updatePressed))
        updateButton.controlSize = .regular
        updateButton.font = .systemFont(ofSize: 12, weight: .medium)
        updateButton.setContentCompressionResistancePriority(.required, for: .horizontal)

        let hero = NSStackView(views: [emblem, titleStack, heroSpacer, updateButton])
        hero.alignment = .centerY
        hero.spacing = 12
        column.addArrangedSubview(hero)
        hero.widthAnchor.constraint(equalTo: column.widthAnchor).isActive = true

        // Feature tags row
        let pills = NSStackView(views: [
            makePill("深浅主题矩阵", tint: NSColor(red: 0.42, green: 0.36, blue: 0.88, alpha: 1)),
            makePill("动态交互特效", tint: NSColor(red: 0.05, green: 0.54, blue: 0.84, alpha: 1)),
            makePill("像素桌面宠物", tint: NSColor(red: 0.84, green: 0.28, blue: 0.55, alpha: 1)),
        ])
        pills.alignment = .centerY
        pills.spacing = 8
        pills.setContentCompressionResistancePriority(.required, for: .vertical)
        column.addArrangedSubview(pills)

        // Telemetry status card
        let card = NSBox()
        card.boxType = .custom
        card.borderWidth = 1
        card.cornerRadius = 14
        card.fillColor = NSColor.white.withAlphaComponent(0.92)
        card.borderColor = NSColor(red: 0.84, green: 0.88, blue: 0.94, alpha: 1)
        card.contentViewMargins = .zero

        let cardContent = NSView()
        card.contentView = cardContent

        statusDot = NSView()
        statusDot.wantsLayer = true
        statusDot.layer?.cornerRadius = 5
        statusDot.translatesAutoresizingMaskIntoConstraints = false
        statusDot.widthAnchor.constraint(equalToConstant: 10).isActive = true
        statusDot.heightAnchor.constraint(equalToConstant: 10).isActive = true

        statusTitle = NSTextField(labelWithString: "")
        statusTitle.font = .systemFont(ofSize: 13.5, weight: .semibold)
        statusTitle.textColor = NSColor(red: 0.11, green: 0.13, blue: 0.18, alpha: 1)

        statusBadge = NSTextField(labelWithString: "IDLE")
        statusBadge.font = .monospacedSystemFont(ofSize: 10.5, weight: .semibold)
        statusBadge.textColor = NSColor(red: 0.35, green: 0.42, blue: 0.52, alpha: 1)
        statusBadge.alignment = .right

        let cardTopSpacer = NSView()
        cardTopSpacer.setContentHuggingPriority(.defaultLow, for: .horizontal)

        let cardTop = NSStackView(views: [statusDot, statusTitle, cardTopSpacer, statusBadge])
        cardTop.alignment = .centerY
        cardTop.spacing = 8

        statusDetail = NSTextField(wrappingLabelWithString: "")
        statusDetail.font = .systemFont(ofSize: 12)
        statusDetail.textColor = NSColor(red: 0.38, green: 0.43, blue: 0.51, alpha: 1)
        statusDetail.maximumNumberOfLines = 2

        let cardStack = NSStackView(views: [cardTop, statusDetail])
        cardStack.orientation = .vertical
        cardStack.alignment = .leading
        cardStack.spacing = 6
        cardStack.translatesAutoresizingMaskIntoConstraints = false
        cardContent.addSubview(cardStack)
        column.addArrangedSubview(card)

        // Auto-apply LaunchAgent checkbox
        autoApplyCheckbox = NSButton(checkboxWithTitle: "随 Codex 自动应用（开机静默守护）", target: self, action: #selector(autoApplyToggled))
        autoApplyCheckbox.font = .systemFont(ofSize: 12.5, weight: .medium)
        if let cell = autoApplyCheckbox.cell as? NSButtonCell {
            let attr = NSAttributedString(
                string: "随 Codex 自动应用（开机静默守护）",
                attributes: [
                    .foregroundColor: NSColor(red: 0.13, green: 0.16, blue: 0.22, alpha: 1),
                    .font: NSFont.systemFont(ofSize: 12.5, weight: .medium),
                ]
            )
            cell.attributedTitle = attr
        }
        column.addArrangedSubview(autoApplyCheckbox)

        // Hint line
        let hint = NSTextField(wrappingLabelWithString: "点击「启动 Sunbow」或勾选上方开关，都会开启开机静默守护；之后直接打开 Codex 即可自动生效，随时可点击「撤回效果」停用。")
        hint.font = .systemFont(ofSize: 11.5)
        hint.textColor = NSColor(red: 0.46, green: 0.51, blue: 0.59, alpha: 1)
        hint.maximumNumberOfLines = 2
        column.addArrangedSubview(hint)

        // Action Bar
        stopButton = makeButton("撤回效果", action: #selector(stopPressed))
        previewButton = makeButton("独立预览", action: #selector(previewPressed))
        startButton = makeButton("启动 Sunbow", action: #selector(startPressed), primary: true)
        startButton.keyEquivalent = "\r"
        startButton.keyEquivalentModifierMask = []

        let actionSpacer = NSView()
        actionSpacer.setContentHuggingPriority(.defaultLow, for: .horizontal)
        let actions = NSStackView(views: [stopButton, actionSpacer, previewButton, startButton])
        actions.alignment = .centerY
        actions.spacing = 10
        column.addArrangedSubview(actions)

        NSLayoutConstraint.activate([
            column.leadingAnchor.constraint(equalTo: content.leadingAnchor, constant: 24),
            column.trailingAnchor.constraint(equalTo: content.trailingAnchor, constant: -24),
            column.topAnchor.constraint(equalTo: content.topAnchor, constant: 40),
            column.bottomAnchor.constraint(lessThanOrEqualTo: content.bottomAnchor, constant: -22),
            card.widthAnchor.constraint(equalTo: column.widthAnchor),
            card.heightAnchor.constraint(greaterThanOrEqualToConstant: 86),
            cardStack.leadingAnchor.constraint(equalTo: cardContent.leadingAnchor, constant: 16),
            cardStack.trailingAnchor.constraint(equalTo: cardContent.trailingAnchor, constant: -16),
            cardStack.topAnchor.constraint(equalTo: cardContent.topAnchor, constant: 14),
            cardStack.bottomAnchor.constraint(lessThanOrEqualTo: cardContent.bottomAnchor, constant: -14),
            cardTop.widthAnchor.constraint(equalTo: cardStack.widthAnchor),
            statusDetail.widthAnchor.constraint(equalTo: cardStack.widthAnchor),
            hint.widthAnchor.constraint(equalTo: column.widthAnchor),
            actions.widthAnchor.constraint(equalTo: column.widthAnchor),
        ])

        setStatus(
            "待命状态",
            "启动后，在 Codex 窗口右上角点击「Sunbow」即可打开外观与特效面板。",
            badge: "IDLE",
            color: NSColor(red: 0.55, green: 0.60, blue: 0.68, alpha: 1)
        )
        window.center()
    }

    private func makeButton(_ title: String, action: Selector, primary: Bool = false) -> NSButton {
        let button = NSButton(title: title, target: self, action: action)
        button.bezelStyle = .rounded
        button.controlSize = .large
        button.setContentHuggingPriority(.required, for: .horizontal)
        if primary {
            button.bezelColor = NSColor(red: 0.15, green: 0.39, blue: 0.92, alpha: 1)
        }
        return button
    }

    private func showWindow() {
        window.makeKeyAndOrderFront(nil)
        if #available(macOS 14, *) {
            NSApp.activate()
        } else {
            NSApp.activate(ignoringOtherApps: true)
        }
    }

    private func setStatus(_ title: String, _ detail: String, badge: String, color: NSColor) {
        statusTitle.stringValue = title
        statusDetail.stringValue = detail
        statusDetail.toolTip = detail
        statusBadge.stringValue = badge
        statusBadge.textColor = color.blended(withFraction: 0.25, of: .black) ?? color
        statusDot.layer?.backgroundColor = color.cgColor
        statusDot.layer?.shadowColor = color.cgColor
        statusDot.layer?.shadowOpacity = 0.45
        statusDot.layer?.shadowRadius = 4
        statusDot.layer?.shadowOffset = .zero
    }

    private func updateButtons() {
        let daemonActive = isDaemonLoaded()
        startButton.isEnabled = session == nil && !updatingApp
        previewButton.isEnabled = session == nil && !updatingApp
        stopButton.isEnabled = !updatingApp && (daemonActive || (session.map { !$0.stopping && $0.exitStatus == nil } ?? false))
        if let updateButton {
            updateButton.isEnabled = !checkingUpdate && !updatingApp
            updateButton.title = pendingUpdate != nil ? "立即更新" : (checkingUpdate ? "检查中…" : "检查更新")
        }
    }

    @objc private func updatePressed() {
        if let manifest = pendingUpdate {
            performUpdate(manifest)
        } else {
            checkForUpdates()
        }
    }

    private func currentVersion() -> String {
        (Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String) ?? "0.1.0"
    }

    private func compareVersions(_ a: String, _ b: String) -> Int {
        let pa = a.split(separator: ".").map { Int($0) ?? 0 }
        let pb = b.split(separator: ".").map { Int($0) ?? 0 }
        let count = max(pa.count, pb.count)
        for i in 0..<count {
            let va = i < pa.count ? pa[i] : 0
            let vb = i < pb.count ? pb[i] : 0
            if va != vb { return va > vb ? 1 : -1 }
        }
        return 0
    }

    private func localSourceDir() -> String? {
        guard let dir = Bundle.main.infoDictionary?["SunbowSourceDir"] as? String, !dir.isEmpty else { return nil }
        let buildScript = URL(fileURLWithPath: dir).appendingPathComponent("macos/build-app.sh").path
        return FileManager.default.isExecutableFile(atPath: buildScript) ? dir : nil
    }

    private func checkForUpdates() {
        guard !checkingUpdate, !updatingApp else { return }
        guard let urlStr = Bundle.main.infoDictionary?["SunbowUpdateManifestURL"] as? String,
              let url = URL(string: urlStr) else {
            setStatus("未配置更新源", "请在 Info.plist 中配置 SunbowUpdateManifestURL。", badge: "ERR", color: .systemRed)
            return
        }
        checkingUpdate = true
        pendingUpdate = nil
        updateButtons()
        setStatus("正在检查更新", "正在连接版本清单（当前 v\(currentVersion())）…", badge: "CHECK", color: NSColor(red: 0.22, green: 0.74, blue: 0.97, alpha: 1))

        var req = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 8)
        req.setValue("Sunbow/\(currentVersion())", forHTTPHeaderField: "User-Agent")
        URLSession.shared.dataTask(with: req) { [weak self] data, response, error in
            DispatchQueue.main.async {
                guard let self else { return }
                self.checkingUpdate = false
                if let error {
                    if self.localSourceDir() != nil {
                        self.pendingUpdate = UpdateManifest(version: self.currentVersion(), notes: "远端清单暂不可达，点击「立即更新」可使用本地源码重新构建。", downloadUrl: nil, repoUrl: nil)
                        self.setStatus("可使用本地源码更新", "未能连接远端清单（\(error.localizedDescription)），点击「立即更新」将从本地源码重建。", badge: "LOCAL", color: .systemOrange)
                    } else {
                        self.setStatus("检查更新失败", error.localizedDescription, badge: "ERR", color: .systemRed)
                    }
                    self.updateButtons()
                    return
                }
                guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode), let data else {
                    let code = (response as? HTTPURLResponse)?.statusCode ?? 0
                    self.setStatus("检查更新失败", "远端清单返回状态码 \(code)。", badge: "ERR", color: .systemRed)
                    self.updateButtons()
                    return
                }
                do {
                    let manifest = try JSONDecoder().decode(UpdateManifest.self, from: data)
                    let local = self.currentVersion()
                    if self.compareVersions(manifest.version, local) > 0 {
                        self.pendingUpdate = manifest
                        self.setStatus(
                            "发现新版本 v\(manifest.version)",
                            manifest.notes?.isEmpty == false ? manifest.notes! : "当前版本 v\(local)，点击右上角「立即更新」即可升级。",
                            badge: "UPDATE",
                            color: NSColor(red: 0.20, green: 0.83, blue: 0.60, alpha: 1)
                        )
                    } else {
                        self.pendingUpdate = nil
                        self.setStatus("已是最新版本 v\(local)", "当前已安装最新版本，无需更新。", badge: "OK", color: NSColor(red: 0.20, green: 0.83, blue: 0.60, alpha: 1))
                    }
                } catch {
                    self.setStatus("解析版本清单失败", error.localizedDescription, badge: "ERR", color: .systemRed)
                }
                self.updateButtons()
            }
        }.resume()
    }

    private func performUpdate(_ manifest: UpdateManifest) {
        guard !updatingApp else { return }
        if let dl = manifest.downloadUrl, !dl.isEmpty, let dlURL = URL(string: dl) {
            updatingApp = true
            updateButtons()
            setStatus("正在下载更新包", "正在下载 v\(manifest.version) 并校验签名…", badge: "DL", color: NSColor(red: 0.22, green: 0.74, blue: 0.97, alpha: 1))
            URLSession.shared.downloadTask(with: dlURL) { [weak self] tmpURL, response, error in
                DispatchQueue.main.async {
                    guard let self else { return }
                    if let error {
                        self.updatingApp = false
                        self.setStatus("下载更新失败", error.localizedDescription, badge: "ERR", color: .systemRed)
                        self.updateButtons()
                        return
                    }
                    guard let tmpURL, let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
                        self.updatingApp = false
                        self.setStatus("下载更新失败", "更新包下载响应无效。", badge: "ERR", color: .systemRed)
                        self.updateButtons()
                        return
                    }
                    self.installDownloadedArchive(tmpURL)
                }
            }.resume()
            return
        }
        if let srcDir = localSourceDir() {
            updatingApp = true
            updateButtons()
            setStatus("正在更新并重新构建", "正在拉取源码并重新打包 Sunbow.app…", badge: "BUILD", color: NSColor(red: 0.22, green: 0.74, blue: 0.97, alpha: 1))
            DispatchQueue.global(qos: .userInitiated).async { [weak self] in
                let stage = FileManager.default.temporaryDirectory.appendingPathComponent("sunbow-update-\(UUID().uuidString)", isDirectory: true)
                let newApp = stage.appendingPathComponent("Sunbow.app").path
                do {
                    try FileManager.default.createDirectory(at: stage, withIntermediateDirectories: true)
                    let pullProc = Process()
                    pullProc.executableURL = URL(fileURLWithPath: "/usr/bin/git")
                    pullProc.currentDirectoryURL = URL(fileURLWithPath: srcDir)
                    pullProc.arguments = ["pull", "--ff-only"]
                    pullProc.standardOutput = FileHandle.nullDevice
                    pullProc.standardError = FileHandle.nullDevice
                    try? pullProc.run()
                    pullProc.waitUntilExit()

                    let buildProc = Process()
                    buildProc.executableURL = URL(fileURLWithPath: "/bin/zsh")
                    buildProc.arguments = [URL(fileURLWithPath: srcDir).appendingPathComponent("macos/build-app.sh").path, newApp]
                    let pipe = Pipe()
                    buildProc.standardOutput = pipe
                    buildProc.standardError = pipe
                    try buildProc.run()
                    buildProc.waitUntilExit()
                    if buildProc.terminationStatus != 0 {
                        let out = String(decoding: pipe.fileHandleForReading.readDataToEndOfFile(), as: UTF8.self)
                        throw NSError(domain: "SunbowUpdate", code: 1, userInfo: [NSLocalizedDescriptionKey: out.isEmpty ? "构建脚本执行失败" : String(out.prefix(160))])
                    }
                    DispatchQueue.main.async {
                        self?.replaceCurrentAppAndRelaunch(newAppPath: newApp, stagingDir: stage.path)
                    }
                } catch {
                    try? FileManager.default.removeItem(at: stage)
                    DispatchQueue.main.async {
                        self?.updatingApp = false
                        self?.setStatus("本地更新失败", error.localizedDescription, badge: "ERR", color: .systemRed)
                        self?.updateButtons()
                    }
                }
            }
            return
        }
        if let repoStr = manifest.repoUrl, let repoURL = URL(string: repoStr) {
            NSWorkspace.shared.open(repoURL)
        }
    }

    private func installDownloadedArchive(_ zipURL: URL) {
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            let stage = FileManager.default.temporaryDirectory.appendingPathComponent("sunbow-update-\(UUID().uuidString)", isDirectory: true)
            do {
                try FileManager.default.createDirectory(at: stage, withIntermediateDirectories: true)
                let unzip = Process()
                unzip.executableURL = URL(fileURLWithPath: "/usr/bin/ditto")
                unzip.arguments = ["-xk", zipURL.path, stage.path]
                try unzip.run()
                unzip.waitUntilExit()
                guard unzip.terminationStatus == 0 else {
                    throw NSError(domain: "SunbowUpdate", code: 2, userInfo: [NSLocalizedDescriptionKey: "解压更新包失败"])
                }
                let items = try FileManager.default.contentsOfDirectory(at: stage, includingPropertiesForKeys: nil)
                guard let appURL = items.first(where: { $0.pathExtension == "app" }) else {
                    throw NSError(domain: "SunbowUpdate", code: 3, userInfo: [NSLocalizedDescriptionKey: "更新包中未找到 .app 应用"])
                }
                let verify = Process()
                verify.executableURL = URL(fileURLWithPath: "/usr/bin/codesign")
                verify.arguments = ["--verify", "--deep", "--strict", appURL.path]
                try verify.run()
                verify.waitUntilExit()
                guard verify.terminationStatus == 0 else {
                    throw NSError(domain: "SunbowUpdate", code: 4, userInfo: [NSLocalizedDescriptionKey: "更新包签名校验未通过"])
                }
                DispatchQueue.main.async {
                    self?.replaceCurrentAppAndRelaunch(newAppPath: appURL.path, stagingDir: stage.path)
                }
            } catch {
                try? FileManager.default.removeItem(at: stage)
                DispatchQueue.main.async {
                    self?.updatingApp = false
                    self?.setStatus("安装更新失败", error.localizedDescription, badge: "ERR", color: .systemRed)
                    self?.updateButtons()
                }
            }
        }
    }

    private func replaceCurrentAppAndRelaunch(newAppPath: String, stagingDir: String) {
        let wasDaemon = isDaemonLoaded()
        if wasDaemon { disableDaemon() }
        if let session { stop(session) }
        let targetPath = Bundle.main.bundlePath
        let pid = ProcessInfo.processInfo.processIdentifier
        let extraArg = wasDaemon ? " --args --enable-daemon" : ""
        let escTarget = targetPath.replacingOccurrences(of: "'", with: "'\\''")
        let escNew = newAppPath.replacingOccurrences(of: "'", with: "'\\''")
        let escStage = stagingDir.replacingOccurrences(of: "'", with: "'\\''")
        let cmd = "while kill -0 \(pid) 2>/dev/null; do sleep 0.2; done; rm -rf '\(escTarget)' && mv '\(escNew)' '\(escTarget)' && rm -rf '\(escStage)' && open '\(escTarget)'\(extraArg)"
        let helper = Process()
        helper.executableURL = URL(fileURLWithPath: "/bin/sh")
        helper.arguments = ["-c", cmd]
        helper.standardOutput = FileHandle.nullDevice
        helper.standardError = FileHandle.nullDevice
        try? helper.run()
        NSApp.terminate(nil)
    }

    @objc private func startPressed() {
        if let active = session, active.mode == .start {
            stop(active)
        }
        autoApplyCheckbox.state = .on
        if enableDaemon() {
            setStatus(
                "自动守护已启用",
                "已开启开机静默守护，现在或重启后直接打开 Codex 都会自动生效。",
                badge: "AUTO",
                color: NSColor(red: 0.20, green: 0.83, blue: 0.60, alpha: 1)
            )
        } else {
            autoApplyCheckbox.state = .off
        }
        updateButtons()
    }
    @objc private func previewPressed() { run(.preview) }

    @objc private func stopPressed() {
        if isDaemonLoaded() {
            disableDaemon()
            autoApplyCheckbox.state = .off
            setStatus(
                "Sunbow 已撤回",
                "已停用后台自动守护并通知 Codex 恢复原生外观。",
                badge: "IDLE",
                color: NSColor(white: 0.68, alpha: 1)
            )
            updateButtons()
        }
        if let session { stop(session) }
    }

    @objc private func autoApplyToggled() {
        if autoApplyCheckbox.state == .on {
            if let session, session.mode == .start {
                stop(session)
            }
            if enableDaemon() {
                setStatus(
                    "自动守护已启用",
                    "后续直接打开 Codex 即可自动应用 Sunbow，无需再先打开本窗口。",
                    badge: "AUTO",
                    color: NSColor(red: 0.20, green: 0.83, blue: 0.60, alpha: 1)
                )
            } else {
                autoApplyCheckbox.state = .off
            }
        } else {
            disableDaemon()
            setStatus(
                "已关闭自动应用",
                "已卸载后台守护并撤回当前挂载的 Sunbow 效果。",
                badge: "IDLE",
                color: NSColor(white: 0.68, alpha: 1)
            )
        }
        updateButtons()
    }

    private func launchAgentPlistURL() -> URL {
        FileManager.default.homeDirectoryForCurrentUser
            .appendingPathComponent("Library/LaunchAgents", isDirectory: true)
            .appendingPathComponent("\(daemonLabel).plist")
    }

    private func guiDomainTarget() -> String {
        "gui/\(getuid())"
    }

    @discardableResult
    private func runLaunchctl(_ args: [String]) -> Int32 {
        let proc = Process()
        proc.executableURL = URL(fileURLWithPath: "/bin/launchctl")
        proc.arguments = args
        proc.standardOutput = FileHandle.nullDevice
        proc.standardError = FileHandle.nullDevice
        do {
            try proc.run()
            proc.waitUntilExit()
            return proc.terminationStatus
        } catch {
            return -1
        }
    }

    private func isDaemonLoaded() -> Bool {
        runLaunchctl(["print", "\(guiDomainTarget())/\(daemonLabel)"]) == 0
    }

    private func refreshDaemonStatus() {
        let active = isDaemonLoaded()
        autoApplyCheckbox.state = active ? .on : .off
        if active && session == nil {
            setStatus(
                "自动守护运行中",
                "已注册后台守护：每次打开 Codex 都会自动应用 Sunbow；点击「撤回效果」可随时停用。",
                badge: "AUTO",
                color: NSColor(red: 0.20, green: 0.83, blue: 0.60, alpha: 1)
            )
        }
    }

    private func resolveRuntimePaths() -> (node: String, script: String)? {
        let fileManager = FileManager.default
        let candidates = [
            "/Applications/ChatGPT.app/Contents/Resources/node",
            "/opt/homebrew/bin/node",
            "/usr/local/bin/node",
        ]
        guard let node = candidates.first(where: fileManager.isExecutableFile(atPath:)) else {
            setStatus("找不到 Node.js", "Sunbow 需要 Codex 自带的运行时或 Node.js 22 及以上版本。", badge: "ERR", color: .systemRed)
            return nil
        }
        guard let root = Bundle.main.resourceURL?.appendingPathComponent("SunbowRuntime", isDirectory: true),
              fileManager.isReadableFile(atPath: root.appendingPathComponent("sunbow.mjs").path) else {
            setStatus("启动文件不可用", "Sunbow 应用包缺少运行时文件。", badge: "ERR", color: .systemRed)
            return nil
        }
        return (node, root.appendingPathComponent("sunbow.mjs").path)
    }

    private func enableDaemon() -> Bool {
        guard let paths = resolveRuntimePaths() else { return false }
        let plistURL = launchAgentPlistURL()
        let logsDir = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Logs", isDirectory: true)
        let logPath = logsDir.appendingPathComponent("SunbowDaemon.log").path
        do {
            try FileManager.default.createDirectory(at: plistURL.deletingLastPathComponent(), withIntermediateDirectories: true)
            try FileManager.default.createDirectory(at: logsDir, withIntermediateDirectories: true)
            let plist: [String: Any] = [
                "Label": daemonLabel,
                "ProgramArguments": [paths.node, paths.script, "daemon"],
                "RunAtLoad": true,
                "KeepAlive": true,
                "StandardOutPath": logPath,
                "StandardErrorPath": logPath,
            ]
            let data = try PropertyListSerialization.data(fromPropertyList: plist, format: .xml, options: 0)
            try data.write(to: plistURL, options: .atomic)
        } catch {
            setStatus("写入后台守护配置失败", error.localizedDescription, badge: "ERR", color: .systemRed)
            return false
        }
        _ = runLaunchctl(["bootout", "\(guiDomainTarget())/\(legacyDaemonLabel)"])
        try? FileManager.default.removeItem(at: FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/LaunchAgents/\(legacyDaemonLabel).plist"))
        _ = runLaunchctl(["bootout", "\(guiDomainTarget())/\(daemonLabel)"])
        let code = runLaunchctl(["bootstrap", guiDomainTarget(), plistURL.path])
        if code != 0 {
            setStatus("注册后台守护失败", "launchctl bootstrap 返回状态码 \(code)。", badge: "ERR", color: .systemRed)
            return false
        }
        return true
    }

    private func disableDaemon() {
        _ = runLaunchctl(["bootout", "\(guiDomainTarget())/\(legacyDaemonLabel)"])
        try? FileManager.default.removeItem(at: FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/LaunchAgents/\(legacyDaemonLabel).plist"))
        _ = runLaunchctl(["bootout", "\(guiDomainTarget())/\(daemonLabel)"])
        try? FileManager.default.removeItem(at: launchAgentPlistURL())
    }

    private func run(_ mode: RunMode) {
        guard session == nil else { return }

        let fileManager = FileManager.default
        let candidates = [
            "/Applications/ChatGPT.app/Contents/Resources/node",
            "/opt/homebrew/bin/node",
            "/usr/local/bin/node",
        ]
        guard let node = candidates.first(where: fileManager.isExecutableFile(atPath:)) else {
            setStatus("找不到 Node.js", "Sunbow 需要 Codex 自带的运行时或 Node.js 22 及以上版本。", badge: "ERR", color: .systemRed)
            return
        }
        guard let root = Bundle.main.resourceURL?.appendingPathComponent("SunbowRuntime", isDirectory: true),
              fileManager.isReadableFile(atPath: root.appendingPathComponent("sunbow.mjs").path) else {
            setStatus("启动文件不可用", "Sunbow 应用包缺少运行时文件。", badge: "ERR", color: .systemRed)
            return
        }

        let next = RuntimeSession(mode: mode)
        next.process.executableURL = URL(fileURLWithPath: node)
        next.process.currentDirectoryURL = root
        next.process.arguments = [root.appendingPathComponent("sunbow.mjs").path, mode.rawValue]
        next.process.standardOutput = next.output
        next.process.standardError = next.output
        next.output.fileHandleForReading.readabilityHandler = { [weak self, weak next] reader in
            let data = reader.availableData
            if data.isEmpty { reader.readabilityHandler = nil }
            DispatchQueue.main.async { [weak self, weak next] in
                guard let next else { return }
                self?.receive(data, for: next)
            }
        }
        next.process.terminationHandler = { [weak self, weak next] process in
            let status = process.terminationStatus
            DispatchQueue.main.async { [weak self, weak next] in
                guard let next else { return }
                self?.exited(status, for: next)
            }
        }
        session = next
        setStatus(mode.startupTitle, "等待 Codex 主窗口加载并建立本地回环连接…", badge: "BOOT", color: NSColor(red: 0.22, green: 0.74, blue: 0.97, alpha: 1))
        updateButtons()

        do {
            try next.process.run()
        } catch {
            next.output.fileHandleForReading.readabilityHandler = nil
            session = nil
            setStatus("无法启动 Sunbow", error.localizedDescription, badge: "ERR", color: .systemRed)
            updateButtons()
        }
    }

    private func stop(_ active: RuntimeSession) {
        guard !active.stopping else { return }
        active.stopping = true
        setStatus("正在撤回效果", "正在等待 Sunbow 清理窗口样式与特效层…", badge: "STOP", color: .systemOrange)
        updateButtons()
        if active.process.isRunning { active.process.terminate() }
        DispatchQueue.main.asyncAfter(deadline: .now() + 15) { [weak self, weak active] in
            guard let self, let active, self.session === active, active.process.isRunning else { return }
            self.setStatus("Sunbow 仍在退出", "窗口样式正在恢复，完成后可以退出 Sunbow。", badge: "WAIT", color: .systemOrange)
            if self.quitting {
                self.quitting = false
                NSApp.reply(toApplicationShouldTerminate: false)
            }
        }
    }

    private func receive(_ data: Data, for active: RuntimeSession) {
        guard session === active else { return }
        active.bufferedOutput.append(data)
        while let newline = active.bufferedOutput.firstIndex(of: 10) {
            let text = String(decoding: active.bufferedOutput[..<newline], as: UTF8.self)
            active.bufferedOutput.removeSubrange(...newline)
            acceptLine(text, for: active)
        }
        if data.isEmpty {
            active.reachedEOF = true
            finalizeIfReady(active)
        } else if active.bufferedOutput.count > 8192 {
            active.bufferedOutput.removeFirst(active.bufferedOutput.count - 8192)
        }
    }

    private func acceptLine(_ text: String, for active: RuntimeSession) {
        let line = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !line.isEmpty else { return }
        active.latestLine = String(line.prefix(200))
        if line.hasPrefix("Sunbow 已挂载") || line.hasPrefix("Arclight 已挂载") { active.mounted = true }
        if !active.stopping {
            let title = active.mounted ? active.mode.activeTitle : active.mode.startupTitle
            let badge = active.mounted ? active.mode.liveBadge : "BOOT"
            let color = active.mounted
                ? NSColor(red: 0.20, green: 0.83, blue: 0.60, alpha: 1)
                : NSColor(red: 0.22, green: 0.74, blue: 0.97, alpha: 1)
            setStatus(title, active.latestLine ?? "", badge: badge, color: color)
        }
    }

    private func exited(_ status: Int32, for active: RuntimeSession) {
        guard session === active else { return }
        active.exitStatus = status
        finalizeIfReady(active)
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { [weak self, weak active] in
            guard let active, self?.session === active else { return }
            active.reachedEOF = true
            self?.finalizeIfReady(active)
        }
    }

    private func finalizeIfReady(_ active: RuntimeSession) {
        guard active.reachedEOF, let status = active.exitStatus, session === active else { return }
        acceptLine(String(decoding: active.bufferedOutput, as: UTF8.self), for: active)
        active.output.fileHandleForReading.readabilityHandler = nil
        session = nil
        updateButtons()

        if status == 0 {
            setStatus(
                active.mode == .preview ? "独立预览已结束" : "Sunbow 已撤回",
                active.latestLine ?? "窗口样式已恢复。",
                badge: "IDLE",
                color: NSColor(red: 0.55, green: 0.60, blue: 0.68, alpha: 1)
            )
        } else {
            setStatus(
                "Sunbow 未能运行",
                active.latestLine ?? "启动进程已退出。",
                badge: "ERR",
                color: .systemRed
            )
        }
        if quitting {
            quitting = false
            NSApp.reply(toApplicationShouldTerminate: true)
        }
    }
}

let app = NSApplication.shared
private let delegate = ArclightLauncher()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
