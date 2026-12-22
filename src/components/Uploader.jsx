import { useCallback } from "react";
import { useDropzone } from "react-dropzone";

export default function Uploader({ onFile, disabled, error }) {
  const onDrop = useCallback(
    (accepted) => {
      if (accepted[0]) onFile(accepted[0]);
    },
    [onFile]
  );

  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    onDrop,
    disabled,
    multiple: false,
    maxSize: 30 * 1024 * 1024,
    accept: {
      "application/pdf": [".pdf"],
      "text/plain": [".txt"],
      "text/markdown": [".md"],
    },
  });

  const rejection = fileRejections[0]?.errors[0]?.message;

  return (
    <div className="uploader-wrap">
      <div
        {...getRootProps({
          className: `dropzone ${isDragActive ? "active" : ""} ${disabled ? "disabled" : ""}`,
        })}
      >
        <input {...getInputProps()} />
        <div className="dz-icon" aria-hidden="true">{isDragActive ? "⬇" : "📄"}</div>
        <p className="dz-title">{isDragActive ? "Drop it here" : "Drag & drop your notes"}</p>
        <p className="dz-sub">or click to browse · PDF, TXT or MD · up to 20 MB</p>
      </div>
      {(error || rejection) && (
        <p className="error" role="alert">{error || rejection}</p>
      )}
    </div>
  );
}