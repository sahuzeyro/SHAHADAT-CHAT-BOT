const axios = require("axios");
const request = require("request");
const fs = require("fs-extra");
const moment = require("moment-timezone");
const { getAuthor } = require("../../utils/author");

module.exports.config = {
 name: "admin",
 aliases: ["admininfo", "infoadmin"],
 version: "1.0.0",
 hasPermssion: 0,
 credits: "SHAHADAT SAHU",
 description: "Show Owner Info",
 commandCategory: "info",
 usages: "admin",
 cooldowns: 2
};

module.exports.run = async function({ api, event }) {
 const author = getAuthor();
 const time = moment().tz("Asia/Dhaka").format("DD/MM/YYYY hh:mm:ss A");

 const body = `
┌───────────────⭓
│ 𝗢𝗪𝗡𝗘𝗥 𝗗𝗘𝗧𝗔𝗜𝗟𝗦
├───────────────
│👤 𝐍𝐚𝐦𝐞 : ${author.name}
│🚹 𝐆𝐞𝐧𝐝𝐞𝐫 : ${author.gender}
│❤️ 𝐑𝐞𝐥𝐚𝐭𝐢𝐨𝐧 : ${author.relationalStatus}
│🎂 𝐀𝐠𝐞 : ${author.age}
│🕌 𝐑𝐞𝐥𝐢𝐠𝐢𝐨𝐧 : ${author.religion}
│🎓 𝐄𝐝𝐮𝐜𝐚𝐭𝐢𝐨𝐧 : ${author.educationDetail}
│🏡 𝐀𝐝𝐝𝐫𝐞𝐬𝐬 : ${author.location}
└───────────────⭓

┌───────────────⭓
│ 𝗖𝗢𝗡𝗧𝗔𝗖𝗧 𝗟𝗜𝗡𝗞𝗦
├───────────────
│📘 𝗙𝗮𝗰𝗲𝗯𝗼𝗼𝗸:
│${author.facebook}
│💬 𝗪𝗵𝗮𝘁𝘀𝗔𝗽𝗽:
│${author.whatsapp}
└───────────────⭓

┌───────────────⭓
│ 🕒 𝗨𝗽𝗱𝗮𝘁𝗲𝗱 𝗧𝗶𝗺𝗲
├───────────────
│ ${time}
└───────────────⭓
 `;

 const photoUrl = author.photos[0];

 if (!photoUrl) {
 return api.sendMessage({ body }, event.threadID);
 }

 const callback = () => api.sendMessage({
 body,
 attachment: fs.createReadStream(__dirname + "/cache/owner.jpg")
 }, event.threadID, () => fs.unlinkSync(__dirname + "/cache/owner.jpg"));

 return request(photoUrl)
 .pipe(fs.createWriteStream(__dirname + '/cache/owner.jpg'))
 .on('close', () => callback());
};
