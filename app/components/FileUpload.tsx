/* లిపిమాల → పత్రం విశ్లేషణ: PDF ఎంచుకోవడం / లాగి వదలడం + "విశ్లేషణ ప్రారంభించండి".
   (ముందు: native "Choose File" బయటికి కనిపించేది, styles లేవు.) */
import { ChangeEvent, useRef } from "react";
import { FileIcon, UploadIcon, InsightsIcon } from "@yuktishaalaa/yuktai/icons";

interface FileUploadProps {
  file: File | null;
  loading: boolean;
  dragOver: boolean;
  onFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onDrop: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragOver: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragLeave: () => void;
  onUpload: () => void;
}

export default function FileUpload({ file, loading, dragOver, onFileChange, onDrop, onDragOver, onDragLeave, onUpload }: FileUploadProps) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="rb-ocr__panel">
      <div
        className={`rb-ocr__drop${dragOver ? " is-over" : ""}`}
        onDrop={(e) => {
          e.preventDefault();
          onDrop(e);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          onDragOver(e);
        }}
        onDragLeave={onDragLeave}
      >
        <FileIcon size={56} aria-hidden="true" />
        <button type="button" className="rb-ocr__btn is-main" onClick={() => input.current?.click()} disabled={loading}>
          <UploadIcon size={20} aria-hidden="true" /> {file ? "వేరే PDF" : "PDF ఎంచుకోండి"}
        </button>
        <input ref={input} type="file" accept="application/pdf,.pdf" hidden onChange={onFileChange} disabled={loading} />
        <p className="rb-ocr__hint">{file ? file.name : "లేదా ఇక్కడికి లాగి వదలండి · 4 MB లోపు · ముఖ్య పదాలు, సారాంశం"}</p>
      </div>
      <div className="rb-ocr__row">
        <button type="button" className="rb-ocr__btn is-main" onClick={onUpload} disabled={loading || !file}>
          <InsightsIcon size={20} aria-hidden="true" /> {loading ? "విశ్లేషణ జరుగుతోంది…" : "విశ్లేషణ ప్రారంభించండి"}
        </button>
      </div>
    </div>
  );
}
