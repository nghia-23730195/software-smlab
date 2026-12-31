import * as Blockly from 'blockly';
import { useEffect, useRef, useState } from 'react';
import { getTranslations, type Language } from '../i18n';

type DialogRequest =
  | { kind: 'prompt'; message: string; defaultValue: string; done: (value: string | null) => void }
  | { kind: 'confirm'; message: string; done: (ok: boolean) => void }
  | { kind: 'alert'; message: string; done: () => void };

/** The dialog takes focus, which closes the palette. Remember the open category and reopen it. */
function rememberOpenCategory(): () => void {
  const toolbox = (Blockly.getMainWorkspace() as Blockly.WorkspaceSvg | null)?.getToolbox();
  const open = toolbox?.getSelectedItem();
  return () => {
    if (open && toolbox && !toolbox.getSelectedItem()) toolbox.setSelectedItem(open);
  };
}

/** In-app replacement for the browser prompt/confirm/alert boxes Blockly opens by default. */
export function BlocklyDialog({ language }: { language: Language }) {
  const [request, setRequest] = useState<DialogRequest | null>(null);
  const [value, setValue] = useState('');
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const reopenCategoryRef = useRef<() => void>(() => {});
  const t = getTranslations(language).editor;

  useEffect(() => {
    Blockly.dialog.setPrompt((message, defaultValue, callback) => {
      reopenCategoryRef.current = rememberOpenCategory();
      setValue(defaultValue);
      setRequest({ kind: 'prompt', message, defaultValue, done: callback });
    });
    Blockly.dialog.setConfirm((message, callback) =>
      setRequest({ kind: 'confirm', message, done: callback }),
    );
    Blockly.dialog.setAlert((message, callback) =>
      setRequest({ kind: 'alert', message, done: () => callback?.() }),
    );
    return () => {
      Blockly.dialog.setPrompt();
      Blockly.dialog.setConfirm();
      Blockly.dialog.setAlert();
    };
  }, []);

  useEffect(() => {
    if (request) dialogRef.current?.showModal();
  }, [request]);

  if (!request) return null;

  const finish = (accepted: boolean) => {
    dialogRef.current?.close();
    setRequest(null);
    // Blockly may open a follow-up dialog from the callback (e.g. "name already used")
    if (request.kind === 'prompt') request.done(accepted ? value : null);
    else if (request.kind === 'confirm') request.done(accepted);
    else request.done();
    reopenCategoryRef.current();
    reopenCategoryRef.current = () => {};
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        finish(false);
      }}
      className="m-auto w-[min(92vw,360px)] rounded-lg border border-[#D8DCD6] bg-white p-4 text-[#141615] backdrop:bg-[#141615]/45"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          finish(true);
        }}
      >
        <label className="block text-sm font-medium" htmlFor="blockly-dialog-input">
          {request.message}
        </label>
        {request.kind === 'prompt' && (
          <input
            id="blockly-dialog-input"
            autoFocus
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onFocus={(e) => e.target.select()}
            className="mt-3 h-9 w-full rounded-md border border-[#D8DCD6] px-2.5 text-sm focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/20 focus:outline-none"
          />
        )}
        <div className="mt-4 flex justify-end gap-2">
          {request.kind !== 'alert' && (
            <button
              type="button"
              onClick={() => finish(false)}
              className="h-8 rounded-md border border-[#D8DCD6] px-3 text-xs font-medium transition hover:bg-[#F5F6F4]"
            >
              {t.cancel}
            </button>
          )}
          <button
            type="submit"
            className="h-8 rounded-md bg-[#0F766E] px-3 text-xs font-semibold text-white transition hover:bg-[#115E59]"
          >
            {t.ok}
          </button>
        </div>
      </form>
    </dialog>
  );
}
