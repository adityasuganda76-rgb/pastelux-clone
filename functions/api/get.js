export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const id = url.searchParams.get('id');

  if (!id) {
    return Response.json({ error: 'ID wajib diisi.' }, { status: 400 });
  }

  const row = await context.env.DB.prepare(
    'SELECT content, created_at FROM pastes WHERE id = ?'
  )
    .bind(id)
    .first();

  if (!row) {
    return Response.json({ error: 'Paste tidak ditemukan atau sudah dihapus.' }, { status: 404 });
  }

  return Response.json(row);
}
