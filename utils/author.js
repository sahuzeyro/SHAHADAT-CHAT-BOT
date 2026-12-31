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

  return raw || "Shahadat Chat Bot";
};

module.exports.withoutScheme = function (url) {
  return toText(url).replace(/^https?:\/\//i, "");
};
