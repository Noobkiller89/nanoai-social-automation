import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET(
    request: NextRequest,
    { params }: { params: { filename: string[] } }
) {
    // Collect all segments (e.g., ["ecostyle", "ad_01.jpg"]) and join them
    // Collect all segments and join them safely
    const pathJoined = params.filename.join(path.sep);
    const filenameJoined = params.filename.join("/"); // for logging/testing
    
    // Brain directory provided in context
    const artifactDir = "C:\\Users\\erick\\.gemini\\antigravity\\brain\\e55a52b2-fef9-4656-a308-92fb6dab4d99";
    const filePath = path.join(artifactDir, pathJoined);
    
    console.log(`[DEBUG ARTIFACT API] Filename: ${filenameJoined}`);
    console.log(`[DEBUG ARTIFACT API] Full Path: ${filePath}`);

    let finalPath = filePath;
    if (!fs.existsSync(filePath)) {
        // Fallback for direct flat filename (Windows/Linux separator mismatch)
        const flatPath = path.join(artifactDir, ...params.filename);
        if (!fs.existsSync(flatPath)) {
            return new NextResponse(null, { status: 404 });
        }
        finalPath = flatPath;
    }

    try {
        const fileBuffer = fs.readFileSync(finalPath);
        const extension = path.extname(filenameJoined).toLowerCase();
        
        let contentType = 'image/png';
        if (extension === '.jpg' || extension === '.jpeg') contentType = 'image/jpeg';
        else if (extension === '.webp') contentType = 'image/webp';
        else if (extension === '.mp4') contentType = 'video/mp4';

        return new NextResponse(fileBuffer, {
            headers: {
                'Content-Type': contentType,
                'Cache-Control': 'public, max-age=31536000, immutable',
            },
        });
    } catch (error) {
        console.error('Error reading artifact:', error);
        return new NextResponse(null, { status: 500 });
    }
}
