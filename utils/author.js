"use strict";

// Flat `Author*` config loader.
// Reads owner identity/contact/photo fields from config.json and
// normalizes them with safe fallbacks. No secrets are handled here.

function toText(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function withoutScheme(url) {
  return toText(url).replace(/^https?:\/\//i, "");
}

function digitsOnly(value) {
  return toText(value).replace(/\D/g, "");
}

function toPhotos(value) {
  if (Array.isArray(value)) {
    return value.map(toText).filter(Boolean);
  }
  const single = toText(value);
  return single ? [single] : [];
}

function getAuthor(config = global.config) {
  const cfg = config || {};

  const name = toText(cfg.AuthorName) || toText(cfg.Author);
  const uid = toText(cfg.AuthorUid);
  const tid = toText(cfg.AuthorTid);

  const nameParts = name.split(/\s+/).filter(Boolean);
  const nickName =
    toText(cfg.AuthorNickName) ||
    (nameParts.length ? nameParts[nameParts.length - 1] : "");

  const education = toText(cfg.AuthorEducation);
  const educationDetail =
    toText(cfg.AuthorEducationDetail) || education;

  const whatsapp = toText(cfg.AuthorWhatsApp);
  const whatsappNumber = digitsOnly(whatsapp);

  const facebook =
    toText(cfg.AuthorFacebook) ||
    (uid ? `https://fb.com/${uid}` : "");
  const messenger =
    toText(cfg.AuthorMessenger) ||
    (uid ? `https://m.me/${uid}` : "");
  const whatsappUrl =
    whatsapp ||
    (whatsappNumber ? `https://wa.me/${whatsappNumber}` : "");

  return {
    name,
    nickName,
    uid,
    tid,
    gender: toText(cfg.AuthorGender),
    religion: toText(cfg.AuthorReligion),
    age: toText(cfg.AuthorAge),
    relationalStatus: toText(cfg.AuthorRelationalStatus),
    profession: toText(cfg.AuthorProfession),
    education,
    educationDetail,
    location: toText(cfg.AuthorLocation),
    facebook,
    messenger,
    whatsapp: whatsappUrl,
    whatsappNumber,
    photos: toPhotos(cfg.AuthorPhotos)
  };
}

const STYLE_RANGES = {
  sansBold: {
    upper: 0x1d5d4, // 𝗔
    lower: 0x1d5ee, // 𝗮
    digit: 0x1d7ec // 𝟬
  },
  serifBold: {
    upper: 0x1d400, // 𝐀
    lower: 0x1d41a, // 𝐚
    digit: 0x1d7ce // 𝟎
  }
};

function styleName(text, style) {
  const range = STYLE_RANGES[style];
  if (!range) return toText(text);

  return toText(text).replace(/[A-Za-z0-9]/g, ch => {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      return String.fromCodePoint(range.upper + (code - 65));
    }
    if (code >= 97 && code <= 122) {
      return String.fromCodePoint(range.lower + (code - 97));
    }
    return String.fromCodePoint(range.digit + (code - 48));
  });
}

module.exports = {
  getAuthor,
  styleName,
  withoutScheme
};
