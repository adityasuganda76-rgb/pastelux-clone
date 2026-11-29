export async function onRequestPost(context) {
  try {
    const { content, pin } = await context.request.json();

    // Validasi PIN dari Environment Variable Cloudflare
    const validPin = context.env.ACCESS_PIN;
    if (!validPin || pin !== validPin) {
      return Response.json({ error: 'PIN salah atau tidak valid.' }, { status: 401 });
    }

    if (!content || typeof content !== 'string' || !content.trim()) {
      return Response.json({ error: 'Teks tidak boleh kosong.' }, { status: 400 });
    }

    if (content.length > 100000) {
      return Response.json({ error: 'Teks maksimal 100.000 karakter.' }, { status: 400 });
    }

    const id = crypto.randomUUID().replace(/-/g, '').slice(0, 7);

    await context.env.DB.prepare(
      'INSERT INTO pastes (id, content) VALUES (?, ?)'
    )
      .bind(id, content)
      .run();

    return Response.json({ id });
  } catch (err) {
    return Response.json({ error: 'Server error' }, { status: 500 });
  }
}
