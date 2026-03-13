export function getPaginationParams(searchParams: Record<string, string | undefined>) {
  const page = Math.max(1, parseInt(searchParams.page || '1', 10))
  const perPage = 20
  const from = (page - 1) * perPage
  const to = from + perPage - 1
  return { page, perPage, from, to }
}
