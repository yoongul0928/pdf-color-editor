import * as pdfjsLib from 'pdfjs-dist';
import { jsPDF } from 'jspdf';

// PDF.js worker 설정
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
}

export interface ProcessingOptions {
  threshold: number;
  darkColor?: string;
  lightColor?: string;
  onProgress?: (current: number, total: number) => void;
}

/**
 * HEX 색상을 RGB로 변환
 */
function hexToRgb(hex: string): [number, number, number] {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return [0, 0, 0];
  return [
    parseInt(result[1], 16),
    parseInt(result[2], 16),
    parseInt(result[3], 16),
  ];
}

/**
 * 픽셀의 밝기를 계산 (Luminance formula)
 */
function calculateLuminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * 이미지 데이터를 threshold 기준으로 색상 변환
 */
function applyThreshold(
  imageData: ImageData,
  threshold: number,
  darkColor: [number, number, number] = [0, 0, 0],
  lightColor: [number, number, number] = [255, 255, 255]
): ImageData {
  const data = imageData.data;
  
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    
    const luminance = calculateLuminance(r, g, b);
    
    if (luminance < threshold) {
      // Dark color
      data[i] = darkColor[0];
      data[i + 1] = darkColor[1];
      data[i + 2] = darkColor[2];
    } else {
      // Light color
      data[i] = lightColor[0];
      data[i + 1] = lightColor[1];
      data[i + 2] = lightColor[2];
    }
    // data[i + 3]는 alpha, 그대로 유지
  }
  
  return imageData;
}

/**
 * PDF 페이지를 Canvas로 렌더링
 */
async function renderPageToCanvas(
  page: pdfjsLib.PDFPageProxy,
  scale: number = 2
): Promise<HTMLCanvasElement> {
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  
  if (!context) {
    throw new Error('Canvas context를 가져올 수 없습니다.');
  }
  
  canvas.height = viewport.height;
  canvas.width = viewport.width;
  
  const renderContext = {
    canvasContext: context,
    viewport: viewport,
  };
  
  await page.render(renderContext).promise;
  return canvas;
}

/**
 * Canvas에 threshold 적용
 */
function processCanvas(
  canvas: HTMLCanvasElement,
  threshold: number,
  darkColor: [number, number, number] = [0, 0, 0],
  lightColor: [number, number, number] = [255, 255, 255]
): HTMLCanvasElement {
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('Canvas context를 가져올 수 없습니다.');
  }
  
  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  const processedData = applyThreshold(imageData, threshold, darkColor, lightColor);
  context.putImageData(processedData, 0, 0);
  
  return canvas;
}

/**
 * PDF 총 페이지 수 가져오기
 */
export async function getTotalPages(file: File): Promise<number> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  return pdf.numPages;
}

/**
 * 특정 페이지 프리뷰 생성
 * threshold가 음수이면 원본을 그대로 반환
 */
export async function generatePreview(
  file: File,
  threshold: number,
  pageNumber: number = 1,
  darkColor: string = '#000000',
  lightColor: string = '#ffffff'
): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const page = await pdf.getPage(pageNumber);
  
  // 원본 렌더링
  const canvas = await renderPageToCanvas(page, 2);
  
  // threshold가 음수이면 원본 반환
  if (threshold < 0) {
    return canvas.toDataURL('image/png');
  }
  
  // Threshold 적용
  const darkRgb = hexToRgb(darkColor);
  const lightRgb = hexToRgb(lightColor);
  const processedCanvas = processCanvas(canvas, threshold, darkRgb, lightRgb);
  
  return processedCanvas.toDataURL('image/png');
}

/**
 * PDF 전체 처리 및 다운로드
 */
export async function processPDF(
  file: File,
  options: ProcessingOptions
): Promise<Blob> {
  const { threshold, darkColor = '#000000', lightColor = '#ffffff', onProgress } = options;
  
  // 색상을 RGB로 변환
  const darkRgb = hexToRgb(darkColor);
  const lightRgb = hexToRgb(lightColor);
  
  // PDF 로드
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const numPages = pdf.numPages;
  
  // 첫 페이지 크기로 jsPDF 초기화
  const firstPage = await pdf.getPage(1);
  const viewport = firstPage.getViewport({ scale: 2 });
  
  // A4 비율에 맞춰 PDF 생성 (portrait/landscape 자동 판단)
  const orientation = viewport.width > viewport.height ? 'landscape' : 'portrait';
  const outputPdf = new jsPDF({
    orientation,
    unit: 'px',
    format: [viewport.width, viewport.height],
    compress: true,
  });
  
  // 첫 페이지는 자동 생성되므로 flag로 관리
  let isFirstPage = true;
  
  // 모든 페이지 처리
  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    // Progress callback
    if (onProgress) {
      onProgress(pageNum, numPages);
    }
    
    // 페이지 렌더링
    const page = await pdf.getPage(pageNum);
    const canvas = await renderPageToCanvas(page, 2);
    const processedCanvas = processCanvas(canvas, threshold, darkRgb, lightRgb);
    
    // 이미지로 변환하여 PDF에 추가
    const imgData = processedCanvas.toDataURL('image/jpeg', 0.95);
    
    if (!isFirstPage) {
      outputPdf.addPage([viewport.width, viewport.height], orientation);
    }
    
    outputPdf.addImage(
      imgData,
      'JPEG',
      0,
      0,
      viewport.width,
      viewport.height,
      undefined,
      'FAST'
    );
    
    isFirstPage = false;
    
    // UI가 멈추지 않도록 짧은 대기
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  
  // PDF Blob 반환
  return outputPdf.output('blob');
}

/**
 * 처리된 PDF 다운로드
 */
export function downloadPDF(blob: Blob, filename: string = 'processed.pdf'): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
