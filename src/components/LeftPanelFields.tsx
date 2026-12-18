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
import { useEditorStore } from '../editor/store.ts'
import { createDefaultAnimation, defaultKeyframes } from '../editor/timeline.ts'
import type { Node, NodeAnimation, NodeInteraction, Project } from '../editor/types.ts'
import { FieldControl } from './FieldControl'

export function MediaSrcFields({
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

export function LinkHrefFields({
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

export function AnimationFields({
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
        <p className="text-xs text-neutral-500 dark:text-neutral-400">{t('anim.empty')}</p>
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

export function InteractionFields({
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
      {list.length === 0 ? (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">{t('ix.empty')}</p>
      ) : null}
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
                    label: `${target.name} ┬╖ ${t(`block.${target.type}`)}`,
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
