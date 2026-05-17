import { useMemo } from "react";

import { formatSavedIndicator } from "@/Utilities/date";
import { useProjectEditor } from "@/Features/ProjectWorkspace/ProjectEditorContext";

export const useProjectEditorViewModel = () => {
  const editor = useProjectEditor();

  return useMemo(
    () => ({
      ...editor,
      savedIndicator: formatSavedIndicator(editor.lastSavedAt),
    }),
    [editor],
  );
};
