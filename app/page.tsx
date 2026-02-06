'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Upload, Download, FileText, Loader2, ImageIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { generatePreview, processPDF, downloadPDF, getTotalPages } from '@/utils/PdfProcessor';

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [threshold, setThreshold] = useState(200);
  const [darkColor, setDarkColor] = useState('#000000'); // threshold 미만
  const [lightColor, setLightColor] = useState('#ffffff'); // threshold 이상
  const [preview, setPreview] = useState<string | null>(null);
  const [originalPreview, setOriginalPreview] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGeneratingPreview, setIsGeneratingPreview] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const darkColorRef = useRef(darkColor);
  const lightColorRef = useRef(lightColor);

  useEffect(() => {
    darkColorRef.current = darkColor;
    lightColorRef.current = lightColor;
  }, [darkColor, lightColor]);

  // 파일 선택 핸들러
  const handleFileChange = useCallback(async (selectedFile: File | null) => {
    if (!selectedFile || selectedFile.type !== 'application/pdf') {
      alert('PDF 파일만 업로드 가능합니다.');
      return;
    }

    setFile(selectedFile);
    setPreview(null);
    setOriginalPreview(null);
    setCurrentPage(1);

    // 총 페이지 수 가져오기
    setIsGeneratingPreview(true);
    try {
      const pages = await getTotalPages(selectedFile);
      setTotalPages(pages);
      
      // 첫 페이지 원본과 변환본 프리뷰 생성
      const originalUrl = await generatePreview(selectedFile, -1, 1);
      const processedUrl = await generatePreview(selectedFile, threshold, 1, darkColor, lightColor);
      setOriginalPreview(originalUrl);
      setPreview(processedUrl);
    } catch (error) {
      console.error('프리뷰 생성 실패:', error);
      alert('프리뷰 생성에 실패했습니다.');
    } finally {
      setIsGeneratingPreview(false);
    }
  }, [threshold]);

  // Threshold 변경 시 즉시 상태 업데이트, 미리보기는 디바운스
  const handleThresholdChange = useCallback((newThreshold: number) => {
    setThreshold(newThreshold);

    // 기존 타이머 클리어
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // 300ms 후 미리보기 생성
    debounceTimerRef.current = setTimeout(async () => {
      if (file && !isGeneratingPreview) {
        setIsGeneratingPreview(true);
        try {
          const previewUrl = await generatePreview(file, newThreshold, currentPage, darkColor, lightColor);
          setPreview(previewUrl);
        } catch (error) {
          console.error('프리뷰 업데이트 실패:', error);
        } finally {
          setIsGeneratingPreview(false);
        }
      }
    }, 300);
  }, [file, isGeneratingPreview, currentPage, darkColor, lightColor]);

  // 색상 변경 시 즉시 상태 업데이트, 미리보기는 디바운스
  const handleColorChange = useCallback((color: string, isLight: boolean) => {
    if (isLight) {
      setLightColor(color);
      lightColorRef.current = color;
    } else {
      setDarkColor(color);
      darkColorRef.current = color;
    }

    // 기존 타이머 클리어
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // 300ms 후 미리보기 생성
    debounceTimerRef.current = setTimeout(async () => {
      if (file && !isGeneratingPreview) {
        setIsGeneratingPreview(true);
        try {
          const newDarkColor = !isLight ? color : darkColor;
          const newLightColor = isLight ? color : lightColor;
          const previewUrl = await generatePreview(file, threshold, currentPage, newDarkColor, newLightColor);
          setPreview(previewUrl);
        } catch (error) {
          console.error('색상 업데이트 실패:', error);
        } finally {
          setIsGeneratingPreview(false);
        }
      }
    }, 300);
  }, [file, isGeneratingPreview, currentPage, threshold, darkColor, lightColor]);

  // 페이지 변경 핸들러
  const handlePageChange = useCallback(async (newPage: number) => {
    if (!file || newPage < 1 || newPage > totalPages || isGeneratingPreview) return;
    
    setCurrentPage(newPage);
    setIsGeneratingPreview(true);
    try {
      const originalUrl = await generatePreview(file, -1, newPage);
      const processedUrl = await generatePreview(file, threshold, newPage, darkColor, lightColor);
      setOriginalPreview(originalUrl);
      setPreview(processedUrl);
    } catch (error) {
      console.error('페이지 변경 실패:', error);
    } finally {
      setIsGeneratingPreview(false);
    }
  }, [file, threshold, totalPages, isGeneratingPreview, darkColor, lightColor]);

  // PDF 처리 및 다운로드
  const handleProcess = useCallback(async () => {
    if (!file) return;

    setIsProcessing(true);
    setProgress({ current: 0, total: 0 });

    try {
      const blob = await processPDF(file, {
        threshold,
        darkColor: darkColorRef.current,
        lightColor: lightColorRef.current,
        onProgress: (current, total) => {
          setProgress({ current, total });
        },
      });

      const originalName = file.name.replace('.pdf', '');
      downloadPDF(blob, `${originalName}_processed.pdf`);
    } catch (error) {
      console.error('PDF 처리 실패:', error);
      alert('PDF 처리에 실패했습니다.');
    } finally {
      setIsProcessing(false);
      setProgress({ current: 0, total: 0 });
    }
  }, [file, threshold]);

  // 드래그 앤 드롭 핸들러
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFile = e.dataTransfer.files[0];
    handleFileChange(droppedFile);
  }, [handleFileChange]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-blue-400 to-purple-500 text-transparent bg-clip-text">
            PDF Color Editor
          </h1>
          <p className="text-gray-400 text-lg">
            PDF의 색을 수정해보세요
          </p>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 gap-6">
          {/* Control Panel - Upload & Settings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* File Upload Area */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`
                relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer
                transition-all duration-300 hover:border-blue-500 hover:bg-gray-800/50
                ${isDragging ? 'border-blue-500 bg-gray-800/50 scale-105' : 'border-gray-600'}
                ${file ? 'bg-gray-800/30' : ''}
              `}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                className="hidden"
              />
              
              {file ? (
                <div className="space-y-2">
                  <FileText className="w-10 h-10 mx-auto text-blue-400" />
                  <div>
                    <p className="text-sm font-semibold text-blue-400 truncate">{file.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setFile(null);
                      setPreview(null);
                    }}
                    className="text-xs text-gray-400 hover:text-red-400 transition-colors"
                  >
                    제거
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="w-10 h-10 mx-auto text-gray-400" />
                  <div>
                    <p className="text-sm font-semibold">PDF 파일을 드래그하거나 클릭</p>
                    <p className="text-xs text-gray-400 mt-1">또는 클릭하여 선택</p>
                  </div>
                </div>
              )}
            </div>

            {/* Threshold & Color Settings */}
            <div className="bg-gray-800/50 rounded-lg p-3 border border-gray-700 flex flex-col">
              {/* Threshold Control */}
              <label className="block">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-semibold text-sm">Threshold</span>
                  <span className="text-lg font-bold text-blue-400">{threshold}</span>
                </div>

              </label>

              {/* Color Settings */}
              <div className="flex-1 pt-2 flex flex-row justify-between items-center">
                {/* Dark Color (below threshold) */}
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={darkColor}
                    onChange={(e) => handleColorChange(e.target.value, false)}
                    disabled={!file || isGeneratingPreview}
                    className="w-7 h-7 rounded cursor-pointer disabled:opacity-50"
                  />
                  <span className="text-xs text-gray-400 font-mono">{darkColor.toUpperCase()}</span>
                </div>
                <div className="flex-1 mx-4">
                <input
                  type="range"
                  min="0"
                  max="255"
                  value={threshold}
                  onChange={(e) => handleThresholdChange(Number(e.target.value))}
                  disabled={!file || isGeneratingPreview}
                  className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
                />
                </div>

                {/* Light Color (above threshold) */}
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={lightColor}
                    onChange={(e) => handleColorChange(e.target.value, true)}
                    disabled={!file || isGeneratingPreview}
                    className="w-7 h-7 rounded cursor-pointer disabled:opacity-50"
                  />
                  <span className="text-xs text-gray-400 font-mono">{lightColor.toUpperCase()}</span>
                </div>
              </div>
            </div>

            {/* Process Button */}
            <button
              onClick={handleProcess}
              disabled={!file || isProcessing || isGeneratingPreview}
              className={`
                w-full py-2 px-3 rounded-lg font-semibold
                flex items-center justify-center gap-1.5
                transition-all duration-300 text-xs
                ${
                  !file || isProcessing || isGeneratingPreview
                    ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 shadow-lg hover:shadow-xl'
                }
              `}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {Math.round((progress.current / progress.total) * 100)}%
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  다운로드
                </>
              )}
            </button>

            {/* Progress Bar */}
            {isProcessing && progress.total > 0 && (
              <div className="bg-gray-800/50 rounded-lg p-2 border border-gray-700">
                <div className="w-full bg-gray-700 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-purple-600 h-full transition-all duration-300 rounded-full"
                    style={{ width: `${(progress.current / progress.total) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Preview Comparison Panel */}
          <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700 flex flex-col h-screen md:h-auto">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <ImageIcon className="w-5 h-5" />
                미리보기
              </h2>
              {totalPages > 0 && (
                <span className="text-xs text-gray-400">
                  {currentPage} / {totalPages}
                </span>
              )}
            </div>
            
            {/* Side by Side Preview */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3 flex-1">
              {/* Original Preview */}
              <div>
                <h3 className="text-xs font-semibold text-gray-300 mb-1 text-center">원본</h3>
                <div className="bg-gray-900 rounded-lg overflow-hidden flex items-center justify-center border border-gray-700 h-full relative">
                  {originalPreview ? (
                    <>
                      <img
                        src={originalPreview}
                        alt="Original"
                        className="w-full h-full object-contain"
                      />
                      {isGeneratingPreview && (
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center rounded-lg">
                          <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-center text-gray-500 text-xs">
                      <ImageIcon className="w-6 h-6 mx-auto mb-1 opacity-50" />
                      <p className="text-xs">원본</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Processed Preview */}
              <div>
                <h3 className="text-xs font-semibold text-gray-300 mb-1 text-center">변환본</h3>
                <div className="bg-gray-900 rounded-lg overflow-hidden flex items-center justify-center border border-gray-700 h-full relative">
                  {preview ? (
                    <>
                      <img
                        src={preview}
                        alt="Processed"
                        className="w-full h-full object-contain"
                      />
                      {isGeneratingPreview && (
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center rounded-lg">
                          <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-center text-gray-500 text-xs">
                      <ImageIcon className="w-6 h-6 mx-auto mb-1 opacity-50" />
                      <p className="text-xs">변환본</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Page Navigation */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-2 border-t border-gray-700">
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1 || isGeneratingPreview}
                  className={`
                    p-1.5 rounded transition-all
                    ${currentPage === 1 || isGeneratingPreview
                      ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                      : 'bg-gray-700 hover:bg-gray-600 text-white'
                    }
                  `}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="1"
                    max={totalPages}
                    value={currentPage}
                    onChange={(e) => {
                      const page = parseInt(e.target.value);
                      if (page >= 1 && page <= totalPages) {
                        handlePageChange(page);
                      }
                    }}
                    disabled={isGeneratingPreview}
                    className="w-12 px-1.5 py-0.5 text-center bg-gray-700 border border-gray-600 rounded text-white text-sm focus:outline-none focus:border-blue-500 disabled:opacity-50"
                  />
                  <span className="text-xs text-gray-400">/ {totalPages}</span>
                </div>

                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages || isGeneratingPreview}
                  className={`
                    p-1.5 rounded transition-all
                    ${currentPage === totalPages || isGeneratingPreview
                      ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                      : 'bg-gray-700 hover:bg-gray-600 text-white'
                    }
                  `}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer Info */}
        <div className="mt-12 text-center text-gray-500 text-sm">
          <p>모든 처리는 브라우저에서 로컬로 수행됩니다. 파일이 서버로 전송되지 않습니다.</p>
        </div>
      </div>

      {/* Custom Slider Styles */}
      <style jsx>{`
        .slider::-webkit-slider-thumb {
          appearance: none;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: linear-gradient(135deg, #3b82f6, #8b5cf6);
          cursor: pointer;
          box-shadow: 0 0 10px rgba(59, 130, 246, 0.5);
        }

        .slider::-moz-range-thumb {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: linear-gradient(135deg, #3b82f6, #8b5cf6);
          cursor: pointer;
          border: none;
          box-shadow: 0 0 10px rgba(59, 130, 246, 0.5);
        }

        .slider:disabled::-webkit-slider-thumb {
          background: #4b5563;
          cursor: not-allowed;
        }

        .slider:disabled::-moz-range-thumb {
          background: #4b5563;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
}
