import type { NodeProps, NodeStyle, NodeType } from './types.ts'

/** Default props and styles for the node types that need them.
 *
 *  Kept as data instead of a switch inside createNode: adding a type is one
 *  entry here, and the defaults can be checked without building a node.
 *  Extracted from the switch that used to live in createNode. */
const DEFAULTS: Partial<Record<NodeType, { props?: NodeProps; style?: NodeStyle }>> = {
  container: {
    style: {
      display: 'block',
      width: '100%',
      maxWidth: '72rem',
      marginInline: 'auto',
      padding: '1rem',
      boxSizing: 'border-box',
    },
  },
  flex: {
    style: {
      display: 'flex',
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'stretch',
      justifyContent: 'flex-start',
      gap: '1rem',
      width: '100%',
    },
  },
  grid: {
    style: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: '1rem',
      width: '100%',
    },
  },
  spacer: {
    style: { height: '2rem', width: '100%' },
  },
  divider: {
    style: {
      width: '100%',
      height: '1px',
      backgroundColor: '#d4d4d4',
      border: 'none',
    },
  },
  heading: {
    props: { text: 'عنوان', level: 2 },
    style: {
      fontSize: '1.5rem',
      fontWeight: 700,
      lineHeight: 1.3,
      margin: '0',
      color: '#171717',
    },
  },
  text: {
    props: { text: 'نص الفقرة' },
    style: {
      fontSize: '1rem',
      lineHeight: 1.7,
      margin: '0',
      color: '#404040',
    },
  },
  list: {
    props: { items: ['عنصر 1', 'عنصر 2', 'عنصر 3'], ordered: false },
    style: {
      margin: '0',
      padding: '0 0 0 1.25rem',
      lineHeight: 1.7,
    },
  },
  link: {
    props: { text: 'رابط', href: '#', target: '_self' },
    style: {
      color: '#2563eb',
      textDecoration: 'underline',
    },
  },
  image: {
    props: { src: '', alt: 'صورة' },
    style: {
      display: 'block',
      maxWidth: '100%',
      height: 'auto',
    },
  },
  icon: {
    props: { text: '★', label: 'أيقونة' },
    style: {
      display: 'inline-flex',
      fontSize: '1.25rem',
      lineHeight: 1,
    },
  },
  video: {
    props: { src: '', poster: '', controls: true, autoplay: false, loop: false },
    style: {
      display: 'block',
      width: '100%',
      maxWidth: '40rem',
      aspectRatio: '16 / 9',
      backgroundColor: '#000000',
    },
  },
  button: {
    props: { text: 'زر', type: 'button' },
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '0.5rem 1rem',
      backgroundColor: '#2563eb',
      color: '#ffffff',
      border: 'none',
      borderRadius: '0.375rem',
      cursor: 'pointer',
      fontSize: '0.875rem',
      fontWeight: 500,
    },
  },
  input: {
    props: {
      inputType: 'text',
      name: 'field',
      placeholder: 'أدخل نصًا',
      value: '',
    },
    style: {
      display: 'block',
      width: '100%',
      padding: '0.5rem 0.75rem',
      border: '1px solid #d4d4d4',
      borderRadius: '0.375rem',
      fontSize: '0.875rem',
      boxSizing: 'border-box',
    },
  },
  form: {
    props: { action: '', method: 'post' },
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: '0.75rem',
      width: '100%',
    },
  },
  toggle: {
    props: { text: 'تشغيل', checked: false, disabled: false },
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.5rem',
      cursor: 'pointer',
    },
  },
  tabs: {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: '0.75rem',
      width: '100%',
    },
  },
  modal: {
    props: { open: false },
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: '0.5rem',
      width: '100%',
    },
  },
  carousel: {
    // no interval by default: rotation starts only when the designer sets it
    style: {
      display: 'block',
      width: '100%',
    },
  },
}

/** The defaults for a type, if it has any. */
export function nodeDefaults(type: NodeType): { props?: NodeProps; style?: NodeStyle } {
  return DEFAULTS[type] ?? {}
}
