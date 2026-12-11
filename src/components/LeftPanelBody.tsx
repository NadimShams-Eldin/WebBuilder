import { useEditorStore } from '../editor/store.ts'
import type { Node, NodeAnimation } from '../editor/types.ts'
import { useI18n } from '../editor/useI18n.ts'
import { FieldControl } from './FieldControl'
import { DesignPanel } from './DesignPanel'
import { StyleInspector } from './StyleInspector'
import { CONTENT_FIELDS } from './propertyFields.ts'
import { propToInput, inputToProp } from './propFields.ts'
import {
  AnimationFields,
  InteractionFields,
  LinkHrefFields,
  MediaSrcFields,
} from './LeftPanelFields'

/** The content of the active tab for the selected node. */
export function LeftPanelBody({
  node,
  page,
  tab,
}: {
  node: Node
  page: { root: Node }
  tab: 'content' | 'style' | 'animation' | 'interactions' | 'design'
}) {
  const { t } = useI18n()
  const project = useEditorStore((s) => s.project)
  const updateSelected = useEditorStore((s) => s.updateSelected)

  return (
    <div className="flex-1 overflow-y-auto p-3">
      {tab === 'content' ? (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {t('panel.name')}
            </span>
            <FieldControl
              kind="text"
              value={node.name}
              onChange={(value) => updateSelected({ name: value })}
            />
          </label>
          {node.type === 'link' ? (
            <LinkHrefFields
              node={node}
              project={project}
              t={t}
              onChange={(href) => updateSelected({ props: { href } })}
            />
          ) : null}
          {node.type === 'image' || node.type === 'video' ? (
            <MediaSrcFields
              node={node}
              project={project}
              field="src"
              t={t}
              onChange={(src) => updateSelected({ props: { src } })}
            />
          ) : null}
          {node.type === 'video' ? (
            <MediaSrcFields
              node={node}
              project={project}
              field="poster"
              t={t}
              onChange={(poster) => updateSelected({ props: { poster } })}
            />
          ) : null}
          {(CONTENT_FIELDS[node.type] ?? [])
            .filter(
              (field) =>
                !(node.type === 'link' && field.key === 'href') &&
                !((node.type === 'image' || node.type === 'video') && field.key === 'src') &&
                !(node.type === 'video' && field.key === 'poster'),
            )
            .map((field) => (
              <label key={field.key} className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  {t(field.labelKey)}
                </span>
                <FieldControl
                  kind={field.kind}
                  value={propToInput(node, field.key)}
                  options={field.optionKeys?.map((option) => ({
                    value: option.value,
                    label: option.label ?? (option.labelKey ? t(option.labelKey) : option.value),
                  }))}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  onChange={(value) => updateSelected({ props: inputToProp(field.key, value) })}
                />
              </label>
            ))}
        </div>
      ) : tab === 'style' ? (
        <StyleInspector node={node} onChange={(style) => updateSelected({ style })} />
      ) : tab === 'animation' ? (
        <AnimationFields
          animation={node.animation as NodeAnimation}
          onChange={(animation) => updateSelected({ animation })}
          t={t}
        />
      ) : tab === 'design' ? (
        <DesignPanel />
      ) : (
        <InteractionFields
          node={node}
          pageRoot={page.root}
          onChange={(interactions) => updateSelected({ interactions })}
          t={t}
        />
      )}
    </div>
  )
}
