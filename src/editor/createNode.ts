import { CONTAINER_TYPES, type ContainerType, type Node, type NodeType } from './types.ts'
import { nodeDefaults } from './nodeDefaults.ts'

let nodeSeq = 0

export function resetNodeIdSeq(value = 0): void {
  nodeSeq = value
}

export function createId(prefix = 'n'): string {
  nodeSeq += 1
  return `${prefix}_${nodeSeq.toString(36)}`
}

export const NODE_TYPE_LABELS: Record<NodeType, string> = {
  container: 'حاوية',
  flex: 'صندوق مرن',
  grid: 'شبكة',
  spacer: 'مسافة',
  divider: 'فاصل',
  heading: 'عنوان',
  text: 'نص',
  list: 'قائمة',
  link: 'رابط',
  image: 'صورة',
  icon: 'أيقونة',
  video: 'فيديو',
  button: 'زر',
  input: 'حقل إدخال',
  form: 'نموذج',
  toggle: 'مفتاح',
  tabs: 'تبويبات',
  modal: 'نافذة منبثقة',
  carousel: 'كاروسيل',
}

export function isContainerType(type: NodeType): type is ContainerType {
  return (CONTAINER_TYPES as readonly string[]).includes(type)
}

/** Builds a node of the given type with its default props, style and name. */
export function createNode(type: NodeType, id?: string): Node {
  const defaults = nodeDefaults(type)
  return {
    id: id ?? createId(),
    type,
    name: NODE_TYPE_LABELS[type],
    props: defaults.props ? { ...defaults.props } : {},
    style: defaults.style ? { ...defaults.style } : {},
    animation: null,
    interactions: [],
    children: [],
  }
}
