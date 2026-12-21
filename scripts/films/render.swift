import Foundation
import CoreGraphics
import CoreText
import Metal

// Render a sequence of product shots, as raw RGBA for the local encoder.
let args = CommandLine.arguments
guard args.count == 8, let gpu = MTLCreateSystemDefaultDevice(), let queue = gpu.makeCommandQueue() else {
    fputs("render filmID width height first last stride samples\n", stderr); exit(1)
}
let nums = args.dropFirst().map{Int($0)!}
let (film,w,h,first,last,step,spp) = (nums[0],nums[1],nums[2],nums[3],nums[4],nums[5],nums[6])
let shader = try String(contentsOfFile:"studio.metal",encoding:.utf8)
var pipeline: MTLComputePipelineState!
do {
    let lib = try gpu.makeLibrary(source:shader, options:nil)
    let function = lib.makeFunction(name:"studio")!
    pipeline = try gpu.makeComputePipelineState(function:function)
} catch { fputs("\(error.localizedDescription)\n", stderr);exit(2) }
let L = 1024
let ctx = CGContext(data:nil,width:L,height:L,bitsPerComponent:8,bytesPerRow:L,space:CGColorSpaceCreateDeviceGray(),bitmapInfo:CGImageAlphaInfo.none.rawValue)!
ctx.setFillColor(gray:0,alpha:1);ctx.fill(CGRect(x:0,y:0,width:L,height:L))
func mark(_ label:String,_ y:CGFloat,_ size:CGFloat,_ desiredWidth:CGFloat,_ fontname:String = "AvenirNext-Bold",_ space:CGFloat=0,_ tilt:CGFloat=0){
    let f = CTFontCreateWithName(fontname as CFString,size,nil)
    let att = [kCTFontAttributeName: f as Any,kCTForegroundColorAttributeName:CGColor(gray:1,alpha:1) as Any,kCTKernAttributeName:space as Any] as CFDictionary
    let line = CTLineCreateWithAttributedString(CFAttributedStringCreate(nil,label as CFString,att))
    let box = CTLineGetBoundsWithOptions(line,[.useGlyphPathBounds])
    ctx.saveGState()
    ctx.translateBy(x:512,y:1024-y)
    ctx.rotate(by:tilt)
    ctx.scaleBy(x:desiredWidth/box.width,y:1)
    ctx.textMatrix = .identity
    ctx.textPosition = CGPoint(x:-box.midX,y:-box.midY)
    CTLineDraw(line,ctx)
    ctx.restoreGState()
}
switch film/2 {
case 0:
    mark("S P A R K L I N G    /    0 1",78,28,530,"AvenirNext-DemiBold")
    mark("ZEST",297,250,958,"AvenirNext-HeavyItalic",-16,0.10)
    mark("GRAPEFRUIT",490,50,546,"AvenirNext-Bold",5,0.10)
    mark("SPARKLING WATER",885,30,440,"AvenirNext-Bold",4)
    mark("330 mL    /    11.2 FL OZ",946,24,330,"AvenirNext-DemiBold",1)
case 1:
    mark("M",502,282,270,"AvenirNext-Heavy",-10)
    mark("M  U  S  E",714,34,228,"AvenirNext-DemiBold")
    mark("A I R     0 1",782,21,157,"AvenirNext-Medium")
default:
    mark("P A R I S",128,30,200,"AvenirNext-Medium",5)
    mark("LUNE",407,213,816,"Didot",4)
    mark("N°  0 7",583,47,190,"Didot-Italic")
    mark("EAU DE PARFUM",781,29,408,"AvenirNext-Medium",5)
    mark("50 ML   /   1.7 FL. OZ.",898,20,292,"AvenirNext-Regular",3)
}
let descriptor=MTLTextureDescriptor.texture2DDescriptor(pixelFormat:.r8Unorm,width:L,height:L,mipmapped:false)
descriptor.usage = [.shaderRead]
let label=gpu.makeTexture(descriptor:descriptor)!
label.replace(region:MTLRegionMake2D(0,0,L,L),mipmapLevel:0,withBytes:ctx.data!,bytesPerRow:L)
let td=MTLTextureDescriptor.texture2DDescriptor(pixelFormat:.rgba8Unorm,width:w,height:h,mipmapped:false)
td.usage = [.shaderWrite]
let out=gpu.makeTexture(descriptor:td)!
var bytes=Data(count:w*h*4)
let start=Date()
var count=0
for frame in stride(from:first,through:last,by:step) {
    autoreleasepool {
        var param=SIMD4<Int32>(Int32(film),Int32(frame),Int32(spp),0)
        let cmd=queue.makeCommandBuffer()!
        let e=cmd.makeComputeCommandEncoder()!
        e.setComputePipelineState(pipeline)
        e.setTexture(out,index:0);e.setTexture(label,index:1)
        e.setBytes(&param,length:16,index:0)
        e.dispatchThreads(MTLSize(width:w,height:h,depth:1),threadsPerThreadgroup:MTLSize(width:16,height:8,depth:1))
        e.endEncoding();cmd.commit();cmd.waitUntilCompleted()
        if let err=cmd.error {fputs("\(err)\n",stderr); exit(3)}
        bytes.withUnsafeMutableBytes { raw in
            out.getBytes(raw.baseAddress!,bytesPerRow:w*4,from:MTLRegionMake2D(0,0,w,h),mipmapLevel:0)
        }
        FileHandle.standardOutput.write(bytes)
        count += 1
        if count % 48 == 0 || frame+step>last {fputs(String(format:"Film %d   %d frames   %.2fs\n",film,count,Date().timeIntervalSince(start)),stderr)}
    }
}
