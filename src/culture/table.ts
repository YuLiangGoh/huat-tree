/**
 * Lunar years 1930 to 2060, taken from the Hong Kong Observatory's published conversion tables:
 * https://www.hko.gov.hk/en/gts/time/conversion.htm
 *
 * Why a table? Intl's Chinese calendar puts New Year 2027 on 7 February. The new moon falls at 23:56
 * Beijing time on the 6th, and the approximation inside ICU rounds it into the next day.
 *
 * Each entry is hex: days from 1 January to New Year (2), leap month or 0 (1), long-month bits (4).
 */
export const FIRST = 1930;
export const LUNAR = (
  '1d60d26 2f0052b 2400a57 19512b6 2c00b5a 22006d4 1730ec9 2900749 1e71693 3100a93 260052b 1a60a5b ' +
  '2d00aad 230056a 1841b55 2b00ba4 2000b49 1521a93 2800a95 1c7152d 2f00536 2400aad 1a515aa 2c005b2 ' +
  '2100da5 1731d4a 2a00d4a 1e80a95 3000a97 2600556 1b60ab5 2d00ad5 23006d2 1840ea5 2b00ea5 200064a ' +
  '1430c97 2700a9b 1d7155a 2f0056a 2400b69 1a51752 2d00b52 2100b25 164164b 2900a4b 1e814ab 30002ad ' +
  '250056d 1b60b69 2e00da9 2300d92 1841d25 2b00d25 20a1a4d 3200a56 27002b6 1c605b5 2f006d5 2400ea9 ' +
  '1a51e92 2d00e92 2200d26 1630a56 2800a57 1e814d6 310035a 25006d5 1b516c9 2e00749 2300693 174152b ' +
  '2a0052b 1f00a5b 152155a 270056a 1c71b55 3000ba4 2500b49 1951a93 2c00a95 210052d 1640aad 2800ab5 ' +
  '1e915aa 31005d2 2600da5 1b61d4a 2e00d4a 2300c95 184152e 2a00556 1f00ab5 15215b2 28006d2 1c60ea5 ' +
  '2f00725 240064b 1950c97 2b00cab 210055a 1630ad6 2900b69 1eb1752 3100b52 2600b25 1b61a4b 2d00a4b ' +
  '22004ab 175055b 2a005ad 1f00b6a 1521b52 2800d92 1d71d25 2f00d25 2400a55 19514ad 2c004b6 20005b5 ' +
  '1630daa 2900ec9 1f81e92 3100e92 2600d26 1b60a56 2d00a57 2200556 17406d5 2a00755 2000749 ' +
  ''
).trim().split(' ');
