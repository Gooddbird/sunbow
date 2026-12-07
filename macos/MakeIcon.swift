import CoreGraphics
import Foundation
import ImageIO

private let colorSpace = CGColorSpace(name: CGColorSpace.sRGB)!

private func color(_ rgb: UInt32, alpha: CGFloat = 1) -> CGColor {
    CGColor(
        red: CGFloat((rgb >> 16) & 255) / 255,
        green: CGFloat((rgb >> 8) & 255) / 255,
        blue: CGFloat(rgb & 255) / 255,
        alpha: alpha
    )
}

private func pt(_ x: CGFloat, _ y: CGFloat) -> CGPoint {
    CGPoint(x: x, y: y)
}

private func radialGlow(
    _ ctx: CGContext,
    center: CGPoint,
    radius: CGFloat,
    inner: CGColor,
    outer: CGColor
) {
    let grad = CGGradient(colorsSpace: colorSpace, colors: [inner, outer] as CFArray, locations: [0, 1])!
    ctx.drawRadialGradient(
        grad,
        startCenter: center,
        startRadius: 0,
        endCenter: center,
        endRadius: radius,
        options: [.drawsAfterEndLocation]
    )
}

private func fourPointStar(center: CGPoint, outerR: CGFloat, innerR: CGFloat) -> CGPath {
    let path = CGMutablePath()
    let steps = 8
    for i in 0..<steps {
        let angle = (CGFloat(i) * .pi / 4) - (.pi / 2)
        let r = (i % 2 == 0) ? outerR : innerR
        let p = CGPoint(x: center.x + cos(angle) * r, y: center.y + sin(angle) * r)
        if i == 0 {
            path.move(to: p)
        } else {
            path.addLine(to: p)
        }
    }
    path.closeSubpath()
    return path
}

private func drawIcon(size: Int) throws -> CGImage {
    guard let ctx = CGContext(
        data: nil,
        width: size,
        height: size,
        bitsPerComponent: 8,
        bytesPerRow: 0,
        space: colorSpace,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else {
        throw IconError.render(size)
    }

    let scale = CGFloat(size) / 1024
    ctx.translateBy(x: 0, y: CGFloat(size))
    ctx.scaleBy(x: scale, y: -scale)

    // macOS squircle tile
    let tileRect = CGRect(x: 80, y: 80, width: 864, height: 864)
    let tile = CGPath(roundedRect: tileRect, cornerWidth: 198, cornerHeight: 198, transform: nil)

    // Warm ivory -> pearl light squircle background
    ctx.saveGState()
    ctx.addPath(tile)
    ctx.clip()

    let bgGrad = CGGradient(
        colorsSpace: colorSpace,
        colors: [color(0xFFFDF8), color(0xF8FAFC), color(0xF1F5F9)] as CFArray,
        locations: [0.0, 0.52, 1.0]
    )!
    ctx.drawLinearGradient(bgGrad, start: pt(140, 100), end: pt(880, 920), options: [])

    // Soft warm sun glow behind the Bauhaus arches
    radialGlow(ctx, center: pt(512, 656), radius: 360, inner: color(0xFDE68A, alpha: 0.34), outer: color(0xFDE68A, alpha: 0))

    // Four concentric Bauhaus rainbow semicircle arches
    let center = pt(512, 656)
    let arches: [(CGFloat, UInt32)] = [
        (336, 0xFB7185),
        (264, 0xFBBF24),
        (192, 0x34D399),
        (120, 0x38BDF8),
    ]
    ctx.setLineCap(.round)
    ctx.setLineWidth(60)
    for (radius, hex) in arches {
        ctx.beginPath()
        ctx.addArc(center: center, radius: radius, startAngle: .pi, endAngle: 0, clockwise: false)
        ctx.setStrokeColor(color(hex))
        ctx.strokePath()
    }

    // Architectural horizon line
    ctx.beginPath()
    ctx.move(to: pt(160, 736))
    ctx.addLine(to: pt(864, 736))
    ctx.setStrokeColor(color(0x0F172A, alpha: 0.16))
    ctx.setLineWidth(16)
    ctx.setLineCap(.round)
    ctx.strokePath()

    // Central golden sun circle with crisp white ring
    let sunRect = CGRect(x: 512 - 72, y: 656 - 72, width: 144, height: 144)
    ctx.setFillColor(color(0xF59E0B))
    ctx.fillEllipse(in: sunRect)
    ctx.setStrokeColor(color(0xFFFFFF))
    ctx.setLineWidth(20)
    ctx.strokeEllipse(in: sunRect)

    // Geometric top triangle & flanking dots
    let tri = CGMutablePath()
    tri.move(to: pt(512, 168))
    tri.addLine(to: pt(552, 240))
    tri.addLine(to: pt(472, 240))
    tri.closeSubpath()
    ctx.addPath(tri)
    ctx.setFillColor(color(0x8B5CF6))
    ctx.fillPath()

    ctx.setFillColor(color(0x38BDF8))
    ctx.fillEllipse(in: CGRect(x: 224 - 28, y: 288 - 28, width: 56, height: 56))
    ctx.setFillColor(color(0xFB7185))
    ctx.fillEllipse(in: CGRect(x: 800 - 28, y: 288 - 28, width: 56, height: 56))

    ctx.restoreGState()

    // Subtle crisp border on light squircle
    ctx.addPath(tile)
    ctx.setStrokeColor(color(0x0F172A, alpha: 0.10))
    ctx.setLineWidth(8)
    ctx.strokePath()

    guard let image = ctx.makeImage() else {
        throw IconError.render(size)
    }
    return image
}

private enum IconError: LocalizedError {
    case arguments
    case render(Int)
    case write(URL)

    var errorDescription: String? {
        switch self {
        case .arguments:
            return "Usage: swift MakeIcon.swift /path/to/Arclight.iconset"
        case .render(let size):
            return "Could not render the \(size) px icon."
        case .write(let url):
            return "Could not write \(url.path)."
        }
    }
}

private func makeIconset() throws {
    guard CommandLine.arguments.count == 2 else {
        throw IconError.arguments
    }

    let destination = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
    try FileManager.default.createDirectory(at: destination, withIntermediateDirectories: true)

    for size in [16, 32, 128, 256, 512] {
        for density in [1, 2] {
            let suffix = density == 2 ? "@2x" : ""
            let url = destination.appendingPathComponent("icon_\(size)x\(size)\(suffix).png")
            let image = try drawIcon(size: size * density)
            guard let png = CGImageDestinationCreateWithURL(url as CFURL, "public.png" as CFString, 1, nil) else {
                throw IconError.write(url)
            }
            CGImageDestinationAddImage(png, image, nil)
            guard CGImageDestinationFinalize(png) else {
                throw IconError.write(url)
            }
        }
    }
}

do {
    try makeIconset()
} catch {
    FileHandle.standardError.write(Data("\(error.localizedDescription)\n".utf8))
    exit(EXIT_FAILURE)
}
