# PDF Color Changer

PDF 파일의 특정 색상(예: 빨간색 답안)을 검정색으로 일괄 변환하는 웹 애플리케이션입니다.

## 🚀 기능

- **파일 업로드**: 드래그 앤 드롭으로 간편하게 PDF 파일 업로드
- **Threshold 조절**: 0~255 범위의 슬라이더로 색상 변환 기준 설정
- **실시간 미리보기**: 첫 페이지의 변환 결과를 즉시 확인
- **고품질 변환**: 원본 해상도를 최대한 유지한 PDF 생성
- **로컬 처리**: 모든 작업이 브라우저에서 수행되어 개인정보 안전
- **다크 모드**: 눈이 편한 현대적인 UI

## 🛠 기술 스택

- **프레임워크**: Next.js 14 (App Router)
- **언어**: TypeScript
- **스타일링**: Tailwind CSS
- **아이콘**: Lucide React
- **PDF 처리**:
  - `pdfjs-dist`: PDF 렌더링
  - `jsPDF`: PDF 생성
  - HTML5 Canvas: 이미지 처리

## 📦 설치 및 실행

### 1. 의존성 설치

```bash
npm install
```

### 2. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 열어 확인하세요.

### 3. 프로덕션 빌드

```bash
npm run build
npm start
```

## 📖 사용 방법

1. **PDF 업로드**: 파일 업로드 영역에 PDF를 드래그하거나 클릭하여 선택
2. **Threshold 조절**: 슬라이더를 움직여 원하는 변환 기준 설정
   - 값이 작을수록 더 어두운 색도 검정으로 변환
   - 기본값: 200
3. **미리보기 확인**: 오른쪽 패널에서 첫 페이지의 변환 결과 확인
4. **다운로드**: "PDF 다운로드" 버튼을 클릭하여 변환된 PDF 저장

## 🔧 작동 원리

1. **PDF 로드**: pdfjs-dist를 사용하여 PDF 파일 로드
2. **렌더링**: 각 페이지를 HTML5 Canvas로 렌더링 (scale 2배)
3. **픽셀 처리**: 
   - Canvas의 `getImageData`로 픽셀 데이터 추출
   - 각 픽셀의 밝기(Luminance) 계산: `0.299R + 0.587G + 0.114B`
   - Threshold 기준으로 흑백 변환
4. **PDF 생성**: jsPDF를 사용하여 처리된 이미지를 PDF로 변환

## 📁 프로젝트 구조

```
pdf-color-changer/
├── app/
│   ├── globals.css          # 전역 스타일
│   ├── layout.tsx           # 루트 레이아웃
│   └── page.tsx             # 메인 페이지
├── utils/
│   └── PdfProcessor.ts      # PDF 처리 로직
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.mjs
```

## 🎨 주요 컴포넌트

### `page.tsx`
메인 UI 컴포넌트:
- 파일 업로드 인터페이스
- Threshold 슬라이더
- 미리보기 패널
- 처리 진행률 표시

### `PdfProcessor.ts`
핵심 PDF 처리 유틸리티:
- `generatePreview()`: 첫 페이지 미리보기 생성
- `processPDF()`: 전체 PDF 처리
- `downloadPDF()`: 처리된 PDF 다운로드
- `calculateLuminance()`: 픽셀 밝기 계산
- `applyThreshold()`: Threshold 기반 흑백 변환

## ⚡ 성능 최적화

- **비동기 처리**: 각 페이지 처리 사이에 짧은 지연을 두어 UI 응답성 유지
- **고해상도 유지**: 2배 스케일 렌더링으로 선명한 결과물
- **효율적인 이미지 압축**: JPEG 95% 품질로 파일 크기 최적화

## 📝 라이선스

MIT License

## 🤝 기여

이슈나 풀 리퀘스트는 언제나 환영합니다!
