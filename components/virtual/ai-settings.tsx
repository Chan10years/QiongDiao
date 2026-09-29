"use client";
import { useState } from "react";
import { createPortal } from "react-dom";
import { RotateCcw, Sparkles, X } from "lucide-react";
import {
  DEEPSEEK_V41_FLASH_PRESET,
  VirtualAiConfigSchema,
  type VirtualAiConfig,
} from "@/src/domain/virtual/ai-config";

export function AiSettings({
  config,
  onSave,
  onReset,
  onUseDefault,
  onClose,
}: {
  config: VirtualAiConfig | null;
  onSave: (config: VirtualAiConfig) => void;
  onReset: () => void;
  onUseDefault?: () => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(
    config ?? { baseUrl: "", apiKey: "", visionModel: "", recipeModel: "" },
  );
  const [error, setError] = useState("");
  return createPortal(
    <div className="modal-backdrop">
      <form
        className="island-dialog ai-settings-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ai-settings-title"
        onSubmit={(event) => {
          event.preventDefault();
          const parsed = VirtualAiConfigSchema.safeParse(draft);
          if (!parsed.success) {
            setError(parsed.error.issues[0]?.message ?? "请检查模型配置。");
            return;
          }
          onSave(parsed.data);
          onClose();
        }}
      >
        <header>
          <h2 id="ai-settings-title">AI 模型配置</h2>
          <button type="button" className="icon-button" aria-label="关闭配置" onClick={onClose}>
            <X />
          </button>
        </header>
        <p>识别照片与调配建议会使用此处的模型设置。</p>
        <button
          className="ai-settings-preset"
          type="button"
          onClick={() => {
            setDraft((current) => ({ ...current, ...DEEPSEEK_V41_FLASH_PRESET }));
            setError("");
          }}
        >
          <Sparkles size={18} />
          一键填充 DeepSeek V4.1 Flash
        </button>
        <label>
          API 地址
          <input
            type="url"
            required
            placeholder="https://api.deepseek.com"
            value={draft.baseUrl}
            onChange={(event) => setDraft({ ...draft, baseUrl: event.target.value })}
          />
        </label>
        <label>
          API 密钥
          <input
            type="password"
            autoComplete="off"
            required
            value={draft.apiKey}
            onChange={(event) => setDraft({ ...draft, apiKey: event.target.value })}
          />
        </label>
        <label>
          图片识别模型
          <input
            required
            placeholder="填写支持图片输入的模型名称"
            value={draft.visionModel}
            onChange={(event) => setDraft({ ...draft, visionModel: event.target.value })}
          />
        </label>
        <label>
          调配与资料模型
          <input
            required
            placeholder="填写支持 JSON 输出的模型名称"
            value={draft.recipeModel}
            onChange={(event) => setDraft({ ...draft, recipeModel: event.target.value })}
          />
        </label>
        <p className="ai-settings-note">
          API 密钥请自行填写，仅保存在当前浏览器标签页。你也可以沿用项目默认配置。
        </p>
        {error && <p role="alert">{error}</p>}
        <button className="primary" type="submit">
          保存配置
        </button>
        {onUseDefault && (
          <button
            type="button"
            onClick={() => {
              onUseDefault();
              onClose();
            }}
          >
            沿用项目默认配置
          </button>
        )}
        {config && (
          <button
            type="button"
            onClick={() => {
              onReset();
              onClose();
            }}
          >
            <RotateCcw size={18} />
            恢复项目默认配置
          </button>
        )}
      </form>
    </div>,
    document.body,
  );
}
