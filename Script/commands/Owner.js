const request = require("request");
const fs = require("fs-extra");
const { getAuthor, styleName, withoutScheme } = require("../../utils/author");

module.exports.config = {
  name: "owner",
  aliases: ["ownerinfo", "owners"],
  version: "1.0.1",
  hasPermssion: 0,
  credits: "SHAHADAT SAHU",
  description: "Show Owner Info with random photo",
  commandCategory: "Information",
  usages: "owner",
  cooldowns: 2
};

module.exports.run = async function ({ api, event }) {

  const author = getAuthor();

  const info = `
👑 𝗢𝗪𝗡𝗘𝗥 𝗜𝗡𝗙𝗢

👤 𝗡𝗮𝗺𝗲: ${styleName(author.name, "sansBold")}
🧸 𝗡𝗶𝗰𝗸 𝗡𝗮𝗺𝗲: ${styleName(author.nickName, "sansBold")}
🎂 𝗔𝗴𝗲: ${styleName(author.age, "sansBold")}
💘 𝗥𝗲𝗹𝗮𝘁𝗶𝗼𝗻: ${styleName(author.relationalStatus, "sansBold")}
🎓 𝗣𝗿𝗼𝗳𝗲𝘀𝘀𝗶𝗼𝗻: ${styleName(author.profession, "sansBold")}
📚 𝗘𝗱𝘂𝗰𝗮𝘁𝗶𝗼𝗻: ${styleName(author.education, "sansBold")}
🏡 𝗔𝗱𝗱𝗿𝗲𝘀𝘀: ${styleName(author.location, "sansBold")}

🔗 𝗖𝗢𝗡𝗧𝗔𝗖𝗧 𝗟𝗜𝗡𝗞𝗦

📘 𝗙𝗮𝗰𝗲𝗯𝗼𝗼𝗸:
${withoutScheme(author.facebook)}

💬 𝗠𝗲𝘀𝘀𝗲𝗻𝗴𝗲𝗿:
${withoutScheme(author.messenger)}

📞 𝗪𝗵𝗮𝘁𝘀𝗔𝗽𝗽:
${withoutScheme(author.whatsapp)}
`;

  const images = author.photos;

  const randomImg = images.length
    ? images[Math.floor(Math.random() * images.length)]
    : null;

  if (!randomImg) {
    return api.sendMessage({ body: info }, event.threadID);
  }

  const filePath = __dirname + "/cache/owner.jpg";

  const callback = () => {
    api.sendMessage(
      {
        body: info,
        attachment: fs.createReadStream(filePath)
      },
      event.threadID,
      () => {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
    );
  };

  return request(encodeURI(randomImg))
    .pipe(fs.createWriteStream(filePath))
    .on("close", callback);
};
