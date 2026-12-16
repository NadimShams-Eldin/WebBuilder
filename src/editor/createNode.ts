import { CONTAINER_TYPES, type ContainerType, type Node, type NodeType } from './types.ts'
import { nodeDefaults } from './nodeDefaults.ts'

let nodeSeq = 0

/** The ids a loaded project owns. The sequence is a module counter, so it
 *  restarts with the page: without this set a reloaded app would mint `n_1`
 *  again while the stored project still owns it, and every write by that id
 *  would land on the wrong node. */
const reservedIds = new Set<string>()

export function resetNodeIdSeq(value = 0): void {
  nodeSeq = value
  reservedIds.clear()
}

/** Holds back ids a project already owns, so a minted id never repeats one. */
export function reserveIds(ids: Iterable<string>): void {
  for (const id of ids) reservedIds.add(id)
}

export function createId(prefix = 'n'): string {
  let id = ''
  do {
    nodeSeq += 1
    id = `${prefix}_${nodeSeq.toString(36)}`
  } while (reservedIds.has(id))
  reservedIds.add(id)
  return id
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
  carousel: 'شرائح',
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
