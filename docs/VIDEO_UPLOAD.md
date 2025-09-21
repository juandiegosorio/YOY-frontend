## Video upload and transcription

`components/VideoUpload.tsx` implements a two-step flow:

1) Upload video to S3 with progress and custom folder structure
2) Trigger background transcription via a parent callback

### Props

- `onVideoUploaded(videoUrl, fileKey)`
- `onUploadComplete(videoUrl, fileKey, transcript?, scriptSegments?, scriptText?)`
- `onUploadStart()`, `onUploadError(error)`, `onStartBackgroundTranscription()`
- Metadata for naming: `patientName`, `sessionDate`, `sessionNumber`, `sessionType`
- `therapistId`, `patientId` (required for S3 path)
- Existing data: `existingVideoUrl`, `existingFileKey`, `existingTranscript`

### Behavior

- Generates file name: `{patientName}_{sessionDate}_sesion_{number}_{type}`
- Upload path: `{therapistId}/{patientId}/{fileName}` via `utils/s3VideoUpload`
- After upload, shows a button to start transcription (delegated to parent)
- Displays transcript/script preview when provided

### Usage

```tsx
<VideoUpload
  therapistId={therapist.id}
  patientId={patient.id}
  patientName={patient.name}
  sessionDate={date}
  sessionNumber={1}
  onVideoUploaded={(url, key) => saveDraft({ video_url: url, file_key: key })}
  onStartBackgroundTranscription={() => startTranscription(draftId)}
/>
```


