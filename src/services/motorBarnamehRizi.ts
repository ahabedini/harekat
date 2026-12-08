import { Barname, Vazife, ItemBedoneBarname } from '../types';
import { parseTimeToMinutes, formatMinutesToTime } from '../utils/persianDate';

// موتور هوشمند برنامه‌ریزی روزانه برای استخراج بازه‌های خالی، جایگزینی و جابه‌جایی کارها
export class MotorBarnamehRizi {
  /**
   * محاسبه شکاف‌ها و بازه‌های زمانی بدون برنامه بین برنامه‌های مرتب‌شده روز
   * فقط شکاف‌های حداقل ۱۵ دقیقه‌ای به عنوان بازه آزاد برگردانده می‌شوند.
   */
  public static mohasebeBazehayeKhali(
    barnameha: Barname[],
    saatShoroRooz: string = '05:00',
    saatPayanRooz: string = '23:30'
  ): ItemBedoneBarname[] {
    // مرتب‌سازی برنامه‌های فعال و ردنشده براساس ساعت شروع
    const sorted = [...barnameha]
      .filter((b) => b.saatAnjam && b.saatPayan && !b.radShode)
      .sort((a, b) => parseTimeToMinutes(a.saatAnjam) - parseTimeToMinutes(b.saatAnjam));

    const gaps: ItemBedoneBarname[] = [];
    let akharinPayanDaqiqeh = parseTimeToMinutes(saatShoroRooz);

    // پیمایش برنامه‌ها و استخراج فاصله‌های آزاد پیش از هر برنامه
    for (const b of sorted) {
      const shoroDaqiqeh = parseTimeToMinutes(b.saatAnjam);
      const payanDaqiqeh = parseTimeToMinutes(b.saatPayan);

      if (shoroDaqiqeh - akharinPayanDaqiqeh >= 15) {
        gaps.push({
          shoro: formatMinutesToTime(akharinPayanDaqiqeh),
          payan: formatMinutesToTime(shoroDaqiqeh),
          moddatDaqiqeh: shoroDaqiqeh - akharinPayanDaqiqeh,
        });
      }

      if (payanDaqiqeh > akharinPayanDaqiqeh) {
        akharinPayanDaqiqeh = payanDaqiqeh;
      }
    }

    // بررسی بازه آزاد پایانی از آخرین برنامه تا پایان شب
    const payanRoozDaqiqeh = parseTimeToMinutes(saatPayanRooz);
    if (payanRoozDaqiqeh - akharinPayanDaqiqeh >= 15) {
      gaps.push({
        shoro: formatMinutesToTime(akharinPayanDaqiqeh),
        payan: formatMinutesToTime(payanRoozDaqiqeh),
        moddatDaqiqeh: payanRoozDaqiqeh - akharinPayanDaqiqeh,
      });
    }

    return gaps;
  }

  /**
   * پیدا کردن اولین زمان خالی مناسب برای یک وظیفه بر اساس مدت زمان مورد نیاز
   */
  public static yaftanAvalinZamanKhaliMonaseb(
    bazehayeKhali: ItemBedoneBarname[],
    moddatDaqiqeh: number
  ): ItemBedoneBarname | null {
    for (const z of bazehayeKhali) {
      if (z.moddatDaqiqeh >= moddatDaqiqeh) {
        return z;
      }
    }
    return null;
  }

  /**
   * پیشنهاد وظایف مناسب از کتابخانه برای جایگزینی یا پر کردن یک بازه زمانی آزاد
   * رتبه‌بندی براساس ضرورت بالاتر و سپس اهمیت بیشتر انجام می‌شود.
   */
  public static daryaftGozinehayeJaygozini(
    vazayef: Vazife[],
    moddatBazeDaqiqeh: number
  ): Vazife[] {
    return vazayef
      .filter((v) => {
        const time = v.mizanZamanEjra || 30;
        const jaMishe = time <= moddatBazeDaqiqeh;
        const shekastani = v.shekastani;
        const gheyrSabet = !v.sabet;
        return jaMishe || shekastani || gheyrSabet;
      })
      .sort((a, b) => {
        // اولویت با ضرورت بالاتر و اهمیت بیشتر (مقادیر انتخاب‌نشده دارای وزن ۰ هستند)
        const az = a.zarorat ?? 0;
        const bz = b.zarorat ?? 0;
        if (az !== bz) return bz - az;
        const aa = a.ahammiat ?? 0;
        const ba = b.ahammiat ?? 0;
        if (aa !== ba) return ba - aa;
        return 0;
      });
  }

  /**
   * جابه‌جایی ساعت اجرای دو برنامه با یکدیگر
   */
  public static jabejayiDoBarname(
    barnameAval: Barname,
    barnameDovom: Barname
  ): [Barname, Barname] {
    const updatedA: Barname = {
      ...barnameAval,
      saatAnjam: barnameDovom.saatAnjam,
      saatPayan: formatMinutesToTime(
        parseTimeToMinutes(barnameDovom.saatAnjam) + barnameAval.mizanZamanEjra
      ),
    };

    const updatedB: Barname = {
      ...barnameDovom,
      saatAnjam: barnameAval.saatAnjam,
      saatPayan: formatMinutesToTime(
        parseTimeToMinutes(barnameAval.saatAnjam) + barnameDovom.mizanZamanEjra
      ),
    };

    return [updatedA, updatedB];
  }

  /**
   * انتقال یک برنامه به یک بازه زمانی آزاد جدید (تعویق در همان روز)
   */
  public static tavighBeZamanKhali(
    barname: Barname,
    bazeJadid: ItemBedoneBarname
  ): Barname {
    const startMins = parseTimeToMinutes(bazeJadid.shoro);
    const endMins = startMins + barname.mizanZamanEjra;

    return {
      ...barname,
      saatAnjam: bazeJadid.shoro,
      saatPayan: formatMinutesToTime(endMins),
    };
  }
}
