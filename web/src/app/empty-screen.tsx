type EmptyScreenProps = {
  title: string
}

export function EmptyScreen({ title }: EmptyScreenProps) {
  return <section className="screen-canvas" aria-label={`${title} screen`} />
}
