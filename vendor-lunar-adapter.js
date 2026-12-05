/* Adapter for the existing calendar interface. kor-lunar 1.7.0, local MIT dependency. */
(function (root) {
    root.KoreanLunarCalendar = class {
        setLunarDate(y,m,d,leap) {
            try {
                this.solar = root.korLunar.toSolar(y,m,d,leap);
                this.lunar = root.korLunar.toLunar(this.solar.year,this.solar.month,this.solar.day);
                return this.lunar.year === y && this.lunar.month === m && this.lunar.day === d && !!this.lunar.isLeapMonth === !!leap;
            } catch (_) { return false; }
        }
        setSolarDate(y,m,d) {
            try {
                this.lunar = root.korLunar.toLunar(y,m,d);
                this.solar = root.korLunar.toSolar(this.lunar.year,this.lunar.month,this.lunar.day,this.lunar.isLeapMonth);
                return this.solar.year === y && this.solar.month === m && this.solar.day === d;
            } catch (_) { return false; }
        }
        getSolarCalendar() { return this.solar; }
        getLunarCalendar() { return {...this.lunar, intercalation: this.lunar.isLeapMonth}; }
    };
})(window);
