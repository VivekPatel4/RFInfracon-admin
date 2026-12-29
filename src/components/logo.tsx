import logo from "../../public/logo.png";
import darkLogo from "../../public/logo.png";
import Image from "next/image";

export function Logo() {
  return (
    <div className="relative h-20 flex items-center justify-center">
      <Image
        src={darkLogo}
        className="w-60 dark:hidden"
        alt="RFinfracon Admin logo"
        role="presentation"
        quality={100}
      />
      <Image
        src={darkLogo}
        className="w-60 hidden dark:block"
        alt="RFinfracon Admin logo"
        role="presentation"
        quality={100}
      />
    </div>
  );
}
