function toText(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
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

const STYLE_RANGES = {
  sansBold: {
    upper: 0x1d5d4,
    lower: 0x1d5ee,
    digit: 0x1d7ec
  },
  serifBold: {
    upper: 0x1d400,
    lower: 0x1d41a,
    digit: 0x1d7ce
  }
};

module.exports.getAuthor = function (config) {
  const cfg = config || global.config || {};

  const name = toText(cfg.AuthorName) || toText(cfg.Author);
  const uid = toText(cfg.AuthorUid);
  const tid = toText(cfg.AuthorTid);

  const nameParts = name.split(/\s+/).filter(Boolean);
  const nickName =
    toText(cfg.AuthorNickName) ||
    (nameParts.length ? nameParts[nameParts.length - 1] : "");

  const whatsapp = toText(cfg.AuthorWhatsApp);
  const whatsappNumber = digitsOnly(whatsapp);

  return {
    name: name,
    nickName: nickName,
    uid: uid,
    tid: tid,
    gender: toText(cfg.AuthorGender),
    religion: toText(cfg.AuthorReligion),
    age: toText(cfg.AuthorAge),
    relationalStatus: toText(cfg.AuthorRelationalStatus),
    profession: toText(cfg.AuthorProfession),
    education: toText(cfg.AuthorEducation),
    location: toText(cfg.AuthorLocation),
    facebook:
      toText(cfg.AuthorFacebook) || (uid ? "https://fb.com/" + uid : ""),
    messenger:
      toText(cfg.AuthorMessenger) || (uid ? "https://m.me/" + uid : ""),
    whatsapp:
      whatsapp || (whatsappNumber ? "https://wa.me/" + whatsappNumber : ""),
    whatsappNumber: whatsappNumber,
    photos: toPhotos(cfg.AuthorPhotos)
  };
};

module.exports.getBotName = function () {
  const cfg = global.config || {};
  const raw = toText(cfg.BOTNAME) || toText(cfg.botName);
  const plain = raw ? raw.normalize("NFKC").trim() : "";

  if (!plain) return "Shahadat Chat Bot";

  return plain
    .split(/\s+/)
    .map(function (word) {
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
};

module.exports.styleName = function (text, style) {
  if (style === undefined) style = "serifBold";

  const range = STYLE_RANGES[style];
  if (!range) return toText(text);

  return toText(text).replace(/[A-Za-z0-9]/g, function (ch) {
    const code = ch.charCodeAt(0);

    if (code >= 65 && code <= 90) {
      return String.fromCodePoint(range.upper + (code - 65));
    }

    if (code >= 97 && code <= 122) {
      return String.fromCodePoint(range.lower + (code - 97));
    }

    return String.fromCodePoint(range.digit + (code - 48));
  });
};

module.exports.withoutScheme = function (url) {
  return toText(url).replace(/^https?:\/\//i, "");
};
