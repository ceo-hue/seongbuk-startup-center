// 회원 비밀번호 바꾸기 — 새 비밀번호를 화면에 안 보이게 입력받아 암호화(bcrypt)해 저장한다.
// 쓰는 법:  npm run set-password -- <회원 번호 또는 이메일>
//   예)     npm run set-password -- 3
// 로컬과 배포 사이트가 같은 DB를 쓰므로, 바꾸는 즉시 배포 사이트에도 적용된다.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const MIN_LENGTH = 8;

/** 입력한 글자를 화면에 보여 주지 않고 한 줄을 읽는다. */
function askHidden(question) {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) return reject(new Error("터미널에서 직접 실행해 주세요."));
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          stdout.write("\n");
          return resolve(value);
        }
        if (ch === "\u0003") {
          stdin.setRawMode(false);
          stdout.write("\n취소했습니다.\n");
          process.exit(130);
        }
        if (ch === "\u0008" || ch === "\u007f") {
          if (value) { value = [...value].slice(0, -1).join(""); stdout.write("\b \b"); }
          continue;
        }
        value += ch;
        stdout.write("*");
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  const target = (process.argv[2] || "").trim();
  if (!target) {
    console.log("쓰는 법: npm run set-password -- <회원 번호 또는 이메일>");
    process.exitCode = 1;
    return;
  }

  const user = /^\d+$/.test(target)
    ? await prisma.user.findUnique({ where: { id: Number(target) } })
    : await prisma.user.findFirst({ where: { email: { equals: target, mode: "insensitive" } } });
  if (!user) {
    console.log("그 회원을 찾지 못했습니다:", target);
    process.exitCode = 1;
    return;
  }

  console.log(`\n대상: ${user.id}번 · ${user.name} · ${user.email} · ${user.role}`);
  console.log(`새 비밀번호는 ${MIN_LENGTH}자 이상으로 정해 주세요. 입력하는 글자는 * 로만 보입니다.\n`);

  const first = await askHidden("새 비밀번호: ");
  if ([...first].length < MIN_LENGTH) {
    console.log(`${MIN_LENGTH}자 이상이어야 합니다. 바꾸지 않았습니다.`);
    process.exitCode = 1;
    return;
  }
  const second = await askHidden("한 번 더 입력: ");
  if (first !== second) {
    console.log("두 번 입력한 비밀번호가 다릅니다. 바꾸지 않았습니다.");
    process.exitCode = 1;
    return;
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { password: await bcrypt.hash(first, 10) },
  });
  console.log(`\n완료: ${user.id}번 계정의 비밀번호를 암호화해 저장했습니다. 배포 사이트에도 바로 적용됩니다.`);
}

main()
  .catch((error) => {
    console.error("실패:", error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
