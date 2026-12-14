# Shared Notes invitations

Only the proposed invitation title is sent to the Pages preview and card endpoints. Guest access remains in the URL fragment, which is not sent in an HTTP request. These endpoints do not receive a note identifier, query Supabase, or return note contents, photos, or access information. The title is intentionally visible to messaging services that generate previews. They can retain a preview even after the actual guest link is revoked. Existing untitled guest URLs remain valid.

The image is drawn by Cloudflare Pages with no outbound fetch or new dependency. The standard HTML guest app still enforces access through Supabase. The email action opens a plain-text draft; download the PNG for mail clients that do not render a web preview.

The bundled generated artwork includes rasterized Playfair Display Bold glyphs. The font is Copyright 2017 The Playfair Project Authors and covered by the [SIL Open Font License](./THIRD_PARTY_PLAYFAIR_DISPLAY_OFL.txt). DejaVu Sans is rasterized only into the static wordmark and invitation label. The image contains Latin-script typography; the full title is always included in Open Graph text even if it needs another script.

The primary action on devices that support file sharing passes the PNG as a file and the unadorned guest URL as text to the operating system share sheet. The receiving app controls whether that text is kept as a caption. Save picture and Copy link remain visible for clients that omit it or cannot accept both. The WhatsApp link-only fallback does not repeat the title.
