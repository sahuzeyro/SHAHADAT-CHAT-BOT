const request = require("request");
const fs = require("fs-extra");
const { getAuthor, withoutScheme } = require("../../utils/author");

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

👤 𝗡𝗮𝗺𝗲: ${author.name}
🧸 𝗡𝗶𝗰𝗸 𝗡𝗮𝗺𝗲: ${author.nickName}
🎂 𝗔𝗴𝗲: ${author.age}
💘 𝗥𝗲𝗹𝗮𝘁𝗶𝗼𝗻: ${author.relationalStatus}
🎓 𝗣𝗿𝗼𝗳𝗲𝘀𝘀𝗶𝗼𝗻: ${author.profession}
📚 𝗘𝗱𝘂𝗰𝗮𝘁𝗶𝗼𝗻: ${author.education}
🏡 𝗔𝗱𝗱𝗿𝗲𝘀𝘀: ${author.location}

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
