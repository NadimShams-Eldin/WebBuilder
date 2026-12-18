export type CanvasFrameRole = 'editor' | 'preview'

/** Identifies the known frame a canvas message came from. A message is only
 *  actionable when its source is the editor window, or the preview window
 *  while preview mode is active. */
export function resolveCanvasFrameRole(
  source: MessageEventSource | null,
  editorWindow: Window | null,
  previewWindow: Window | null,
  preview: boolean,
): CanvasFrameRole | null {
  if (source !== null && source === editorWindow) return 'editor'
  if (preview && source !== null && source === previewWindow) return 'preview'
  return null
}
