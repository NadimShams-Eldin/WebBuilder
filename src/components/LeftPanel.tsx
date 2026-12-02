import {
  ANIMATION_EASINGS,
  ANIMATION_EFFECTS,
  ANIMATION_TRIGGERS,
  DEFAULT_ANIMATION,
  isAnimationEasing,
  isAnimationEffect,
  isAnimationTrigger,
  normalizeAnimation,
} from '../editor/animation.ts'
import { assetHref, isAssetHref, parseAssetHref } from '../editor/assets.ts'
import { internalHref, isInternalHref, parseInternalHref } from '../editor/pages.ts'
import {
  collectNamedNodes,
  createInteraction,
  INTERACTION_ACTIONS,
  INTERACTION_EVENTS,
  isInteractionAction,
  isInteractionEvent,
  nodeInteractions,
} from '../editor/interactions.ts'
import { selectActivePage, useEditorStore } from '../editor/store.ts'
import { createDefaultAnimation, defaultKeyframes } from '../editor/timeline.ts'
import { findNode } from '../editor/tree.ts'
import type { Node, NodeAnimation, NodeInteraction, NodeProps, Project } from '../editor/types.ts'
import { useI18n } from '../editor/useI18n.ts'
import { FieldControl } from './FieldControl'
import { StyleInspector } from './StyleInspector'
import { CONTENT_FIELDS } from './propertyFields.ts'

function propToInput(node: Node, key: string): string {
  const value = node.props[key as keyof NodeProps]
  if (Array.isArray(value)) return value.join('\n')
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (value === undefined || value === null) return ''
  return String(value)
}

function inputToProp(key: string, raw: string): NodeProps {
  if (key === 'items' || key === 'options') {
    return { [key]: raw.split('\n') } as NodeProps
  }
  if (
    key === 'ordered' ||
    key === 'checked' ||
    key === 'controls' ||
    key === 'autoplay' ||
    key === 'loop'
  ) {
    return { [key]: raw === 'true' } as NodeProps
  }
  if (key === 'level') {
    const level = Number(raw)
    return { level: (level >= 1 && level <= 6 ? level : 2) as NodeProps['level'] }
  }
  return { [key]: raw } as NodeProps
}

function MediaSrcFields({
  node,
  project,
  field,
  onChange,
  t,
}: {
  node: Node
  project: Project
  field: 'src' | 'poster'
  onChange: (value: string) => void
  t: (key: string) => string
}) {
  const current = field === 'src' ? node.props.src : node.props.poster
  const assetId = parseAssetHref(current) ?? ''
  const mode = isAssetHref(current) ? 'asset' : 'custom'
  const addAsset = useEditorStore((s) => s.addAsset)

  return (
    <>
      <label className="flex flex-col gap-1">
        <span className="text-xs text-neutral-500 dark:text-neutral-400">
          {t(field === 'src' ? 'prop.src' : 'prop.poster')}
        </span>
        <FieldControl
          kind="select"
          value={mode}
          options={[
            { value: 'asset', label: t('assets.label') },
            { value: 'custom', label: t('assets.custom') },
          ]}
          onChange={(value) => {
            if (value === 'asset') {
              const first = project.assets[0]
              onChange(first ? assetHref(first.id) : '')
              return
            }
            onChange('')
          }}
        />
      </label>
      {mode === 'asset' ? (
        <label className="flex flex-col gap-1">
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('assets.label')}
          </span>
          <FieldControl
            kind="select"
            value={assetId}
            options={[
              { value: '', label: t('assets.none') },
              ...project.assets.map((asset) => ({ value: asset.id, label: asset.name })),
            ]}
            onChange={(value) => onChange(value ? assetHref(value) : '')}
          />
          <label className="mt-1 cursor-pointer text-xs text-blue-600 hover:underline dark:text-blue-400">
            {t('assets.upload')}
            <input
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (!file) return
                addAsset(file).then((asset) => {
                  if (asset) onChange(assetHref(asset.id))
                })
              }}
            />
          </label>
        </label>
      ) : (
        <label className="flex flex-col gap-1">
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('assets.custom')}
          </span>
          <FieldControl kind="text" value={current ?? ''} onChange={onChange} />
        </label>
      )}
    </>
  )
}

function LinkHrefFields({
  node,
  project,
  onChange,
  t,
}: {
  node: Node
  project: Project
  onChange: (href: string) => void
  t: (key: string) => string
}) {
  const internal = isInternalHref(node.props.href)
  const pageId = parseInternalHref(node.props.href) ?? ''
  const mode = internal ? 'internal' : 'custom'

  return (
    <>
      <label className="flex flex-col gap-1">
        <span className="text-xs text-neutral-500 dark:text-neutral-400">{t('prop.href')}</span>
        <FieldControl
          kind="select"
          value={mode}
          options={[
            { value: 'internal', label: t('pages.internal') },
            { value: 'custom', label: t('pages.custom') },
          ]}
          onChange={(value) => {
            if (value === 'internal') {
              const first = project.pages[0]
              onChange(first ? internalHref(first.id) : '#')
              return
            }
            onChange('#')
          }}
        />
      </label>
      {mode === 'internal' ? (
        <label className="flex flex-col gap-1">
          <span className="text-xs text-neutral-500 dark:text-neutral-400">{t('pages.label')}</span>
          <FieldControl
            kind="select"
            value={pageId}
            options={project.pages.map((page) => ({ value: page.id, label: page.name }))}
            onChange={(value) => onChange(internalHref(value))}
          />
        </label>
      ) : (
        <label className="flex flex-col gap-1">
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            {t('pages.custom')}
          </span>
          <FieldControl kind="text" value={node.props.href ?? ''} onChange={onChange} />
        </label>
      )}
    </>
  )
}

function AnimationFields({
  animation,
  onChange,
  t,
}: {
  animation: NodeAnimation | null
  onChange: (animation: NodeAnimation | null) => void
  t: (key: string) => string
}) {
  const enabled = Boolean(animation)
  const current = normalizeAnimation(animation) ?? DEFAULT_ANIMATION
  const setTimelineOpen = useEditorStore((s) => s.setTimelineOpen)
  const timelineOpen = useEditorStore((s) => s.timelineOpen)

  const patch = (partial: Partial<NodeAnimation>) => {
    onChange({ ...current, ...partial })
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-200">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => onChange(event.target.checked ? createDefaultAnimation() : null)}
        />
        {t('anim.enable')}
      </label>
      {enabled ? (
        <>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {t('anim.trigger')}
            </span>
            <FieldControl
              kind="select"
              value={current.trigger}
              options={ANIMATION_TRIGGERS.map((value) => ({
                value,
                label: t(`anim.trigger.${value}`),
              }))}
              onChange={(value) => {
                if (isAnimationTrigger(value)) patch({ trigger: value })
              }}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {t('anim.effect')}
            </span>
            <FieldControl
              kind="select"
              value={current.effect}
              options={ANIMATION_EFFECTS.map((value) => ({
                value,
                label: t(`anim.effect.${value}`),
              }))}
              onChange={(value) => {
                if (isAnimationEffect(value)) {
                  patch({ effect: value, keyframes: defaultKeyframes(value) })
                }
              }}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {t('anim.duration')}
            </span>
            <FieldControl
              kind="number"
              value={String(current.duration)}
              onChange={(value) => patch({ duration: Number(value) })}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {t('anim.delay')}
            </span>
            <FieldControl
              kind="number"
              value={String(current.delay)}
              onChange={(value) => patch({ delay: Number(value) })}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {t('anim.easing')}
            </span>
            <FieldControl
              kind="select"
              value={current.easing}
              options={ANIMATION_EASINGS.map((value) => ({
                value,
                label: value,
              }))}
              onChange={(value) => {
                if (isAnimationEasing(value)) patch({ easing: value })
              }}
            />
          </label>
        </>
      ) : (
        <p className="text-xs text-neutral-400">{t('anim.empty')}</p>
      )}
      <button
        type="button"
        onClick={() => setTimelineOpen(true)}
        className="rounded-md border border-neutral-200 px-3 py-1.5 text-xs text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
      >
        {timelineOpen ? t('tl.title') : t('tl.open')}
      </button>
    </div>
  )
}

function InteractionFields({
  node,
  pageRoot,
  onChange,
  t,
}: {
  node: Node
  pageRoot: Node
  onChange: (interactions: NodeInteraction[]) => void
  t: (key: string) => string
}) {
  const list = nodeInteractions(node)
  const targets = collectNamedNodes(pageRoot).filter((item) => item.id !== pageRoot.id)

  const patchAt = (index: number, partial: Partial<NodeInteraction>) => {
    onChange(list.map((item, i) => (i === index ? { ...item, ...partial } : item)))
  }

  return (
    <div className="flex flex-col gap-3">
      {list.length === 0 ? <p className="text-xs text-neutral-400">{t('ix.empty')}</p> : null}
      {list.map((item, index) => (
        <div
          key={item.id}
          className="flex flex-col gap-2 rounded-md border border-neutral-200 p-2 dark:border-neutral-800"
        >
          <label className="flex flex-col gap-1">
            <span className="text-xs text-neutral-500 dark:text-neutral-400">{t('ix.event')}</span>
            <FieldControl
              kind="select"
              value={item.event}
              options={INTERACTION_EVENTS.map((value) => ({
                value,
                label: t(`ix.event.${value}`),
              }))}
              onChange={(value) => {
                if (isInteractionEvent(value)) patchAt(index, { event: value })
              }}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-neutral-500 dark:text-neutral-400">{t('ix.action')}</span>
            <FieldControl
              kind="select"
              value={item.action}
              options={INTERACTION_ACTIONS.map((value) => ({
                value,
                label: t(`ix.action.${value}`),
              }))}
              onChange={(value) => {
                if (isInteractionAction(value)) patchAt(index, { action: value })
              }}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs text-neutral-500 dark:text-neutral-400">{t('ix.target')}</span>
            <FieldControl
              kind="select"
              value={item.targetId}
              options={[
                { value: node.id, label: t('ix.self') },
                ...targets
                  .filter((target) => target.id !== node.id)
                  .map((target) => ({
                    value: target.id,
                    label: `${target.name} · ${t(`block.${target.type}`)}`,
                  })),
              ]}
              onChange={(value) => patchAt(index, { targetId: value || node.id })}
            />
          </label>
          <button
            type="button"
            onClick={() => onChange(list.filter((_, i) => i !== index))}
            className="self-start text-xs text-red-600 hover:underline dark:text-red-400"
          >
            {t('ix.remove')}
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...list, createInteraction(node.id)])}
        className="rounded-md border border-neutral-200 px-3 py-1.5 text-xs text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
      >
        {t('ix.add')}
      </button>
    </div>
  )
}

export function LeftPanel() {
  const { t } = useI18n()
  const project = useEditorStore((s) => s.project)
  const selectedId = useEditorStore((s) => s.selectedId)
  const updateSelected = useEditorStore((s) => s.updateSelected)
  const width = useEditorStore((s) => s.panelWidths.left)
  const tab = useEditorStore((s) => s.leftTab)
  const setTab = useEditorStore((s) => s.setLeftTab)
  const page = useEditorStore(selectActivePage)
  const node = page && selectedId ? findNode(page.root, selectedId) : null
  const tabClass = (active: boolean) =>
    active
      ? 'flex-1 rounded-md bg-neutral-100 px-3 py-1.5 font-medium text-neutral-900 dark:bg-neutral-800 dark:text-neutral-100'
      : 'flex-1 rounded-md px-3 py-1.5 text-neutral-500 hover:bg-neutral-50 dark:text-neutral-400 dark:hover:bg-neutral-800'

  return (
    <aside
      style={{ width }}
      className="q-panel flex h-full shrink-0 flex-col border-r border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="border-b border-neutral-200 p-3 dark:border-neutral-800">
        <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-200">
          {t('panel.props')}
        </p>
        {node ? (
          <p className="mt-1 truncate text-xs text-neutral-400">
            {node.name} · {t(`block.${node.type}`)}
          </p>
        ) : null}
      </div>

      {!node || !page ? (
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <p className="text-sm text-neutral-400">{t('panel.empty')}</p>
        </div>
      ) : (
        <>
          <div className="flex gap-1 border-b border-neutral-200 p-2 text-sm dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setTab('content')}
              className={tabClass(tab === 'content')}
            >
              {t('tabs.content')}
            </button>
            <button
              type="button"
              onClick={() => setTab('style')}
              className={tabClass(tab === 'style')}
            >
              {t('tabs.style')}
            </button>
            <button
              type="button"
              onClick={() => setTab('animation')}
              className={tabClass(tab === 'animation')}
            >
              {t('tabs.animation')}
            </button>
            <button
              type="button"
              onClick={() => setTab('interactions')}
              className={tabClass(tab === 'interactions')}
            >
              {t('tabs.interactions')}
            </button>
          </div>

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
                          label:
                            option.label ?? (option.labelKey ? t(option.labelKey) : option.value),
                        }))}
                        onChange={(value) =>
                          updateSelected({ props: inputToProp(field.key, value) })
                        }
                      />
                    </label>
                  ))}
              </div>
            ) : tab === 'style' ? (
              <StyleInspector node={node} onChange={(style) => updateSelected({ style })} />
            ) : tab === 'animation' ? (
              <AnimationFields
                animation={node.animation}
                onChange={(animation) => updateSelected({ animation })}
                t={t}
              />
            ) : (
              <InteractionFields
                node={node}
                pageRoot={page.root}
                onChange={(interactions) => updateSelected({ interactions })}
                t={t}
              />
            )}
          </div>
        </>
      )}
    </aside>
  )
}
