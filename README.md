# PDF Color Changer

Transform PDF colors instantly with threshold-based conversion and custom color selection. Perfect for converting red answers to black or adjusting document colors to your preference.

## ✨ Features

- **Easy File Upload** – Drag and drop your PDF or click to select
- **Adjustable Threshold** – Use a slider (0-255) to control color conversion sensitivity
- **Real-time Preview** – See before and after comparisons instantly
- **Multi-page Navigation** – Preview any page in your PDF
- **Custom Colors** – Choose your own colors for light and dark pixels
- **High-Quality Output** – Maintains original resolution in the processed PDF
- **Privacy First** – All processing happens in your browser, nothing is sent to a server
- **Dark Mode** – Eye-friendly modern interface

## 🛠 Technologies Used

- **Framework** – Next.js 14 (App Router)
- **Language** – TypeScript
- **Styling** – Tailwind CSS
- **Icons** – Lucide React
- **PDF Tools**
  - `pdfjs-dist` – PDF rendering
  - `jsPDF` – PDF generation
  - HTML5 Canvas – Image processing

## 📦 Installation & Setup

### Install Dependencies

```bash
npm install
```

### Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
npm start
```

## 📖 How to Use

1. **Upload PDF** – Drag and drop a PDF file or click to browse
2. **Adjust Threshold** – Move the slider to set your conversion sensitivity (0-255)
   - Lower values convert darker colors to your chosen dark color
   - Default: 200
3. **Customize Colors** – Select your preferred colors for light and dark pixels
4. **Preview Changes** – See the converted result in real-time
5. **Navigate Pages** – View different pages to ensure the conversion looks good
6. **Download** – Click the download button to save your converted PDF

## 🔧 How It Works

1. **Load PDF** – The app reads your PDF using pdfjs-dist
2. **Render Pages** – Each page is rendered to an HTML5 Canvas at 2x scale for quality
3. **Process Pixels** – For each pixel:
   - Extract RGB values using Canvas `getImageData`
   - Calculate brightness using the luminance formula: `0.299R + 0.587G + 0.114B`
   - Replace with your chosen color if brightness is above/below the threshold
4. **Generate PDF** – The processed images are combined into a new PDF using jsPDF

## 📁 Project Structure

```
pdf-color-changer/
├── app/
│   ├── globals.css          # Global styles
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Main page component
├── utils/
│   └── PdfProcessor.ts      # PDF processing logic
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── next.config.mjs
```

## 🎨 Main Components

### `page.tsx`
The main UI component featuring:
- File upload interface with drag-and-drop
- Threshold slider for fine-tuning
- Color picker for custom colors
- Real-time preview (original vs. processed)
- Multi-page navigation
- Download functionality

### `PdfProcessor.ts`
Core PDF processing utilities:
- `generatePreview()` – Create a preview of a specific page
- `processPDF()` – Process all pages with custom threshold and colors
- `downloadPDF()` – Trigger browser download
- `calculateLuminance()` – Compute pixel brightness
- `applyThreshold()` – Convert pixels based on threshold
