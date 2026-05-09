import React, { useState, useEffect, useCallback } from 'react';
import { getProvinces, getCities, getDistricts } from '@/services/region';
import type { Region } from '@/services/region';

export interface RegionValue {
  provinceCode: string;
  cityCode: string;
  districtCode: string;
}

export interface RegionNames {
  province: string;
  city: string;
  district: string;
}

export interface RegionPickerProps {
  value?: Partial<RegionValue>;
  onChange?: (codes: RegionValue, names: RegionNames) => void;
  disabled?: boolean;
  className?: string;
}

const selectBaseClass =
  'h-12 px-4 border border-outline-variant rounded-lg bg-surface-container-lowest text-on-surface ' +
  'font-body-md text-body-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary ' +
  'transition-all disabled:opacity-50 disabled:cursor-not-allowed appearance-none cursor-pointer';

export const RegionPicker: React.FC<RegionPickerProps> = ({
  value,
  onChange,
  disabled = false,
  className = '',
}) => {
  const [provinces, setProvinces] = useState<Region[]>([]);
  const [cities, setCities] = useState<Region[]>([]);
  const [districts, setDistricts] = useState<Region[]>([]);

  const [selectedProvince, setSelectedProvince] = useState(value?.provinceCode || '');
  const [selectedCity, setSelectedCity] = useState(value?.cityCode || '');
  const [selectedDistrict, setSelectedDistrict] = useState(value?.districtCode || '');

  const [loading, setLoading] = useState(false);

  // 加载省份列表
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getProvinces()
      .then((list) => {
        if (!cancelled) setProvinces(list);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  // 当 value 从外部变化时同步内部状态
  useEffect(() => {
    if (value?.provinceCode && value.provinceCode !== selectedProvince) {
      setSelectedProvince(value.provinceCode);
    }
    if (value?.cityCode && value.cityCode !== selectedCity) {
      setSelectedCity(value.cityCode);
    }
    if (value?.districtCode && value.districtCode !== selectedDistrict) {
      setSelectedDistrict(value.districtCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.provinceCode, value?.cityCode, value?.districtCode]);

  // 省份变化 → 加载城市
  useEffect(() => {
    if (!selectedProvince) {
      setCities([]);
      setDistricts([]);
      return;
    }
    let cancelled = false;
    getCities(selectedProvince)
      .then((list) => {
        if (!cancelled) setCities(list);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [selectedProvince]);

  // 城市变化 → 加载区县
  useEffect(() => {
    if (!selectedCity) {
      setDistricts([]);
      return;
    }
    let cancelled = false;
    getDistricts(selectedCity)
      .then((list) => {
        if (!cancelled) setDistricts(list);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [selectedCity]);

  const findName = useCallback((list: Region[], code: string) => {
    return list.find((r) => r.code === code)?.name || '';
  }, []);

  const handleProvinceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const code = e.target.value;
    setSelectedProvince(code);
    setSelectedCity('');
    setSelectedDistrict('');
    setCities([]);
    setDistricts([]);
  };

  const handleCityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const code = e.target.value;
    setSelectedCity(code);
    setSelectedDistrict('');
    setDistricts([]);
  };

  const handleDistrictChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const code = e.target.value;
    setSelectedDistrict(code);

    if (code && selectedProvince && selectedCity && onChange) {
      onChange(
        { provinceCode: selectedProvince, cityCode: selectedCity, districtCode: code },
        {
          province: findName(provinces, selectedProvince),
          city: findName(cities, selectedCity),
          district: findName(districts, code),
        }
      );
    }
  };

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-3 gap-3 ${className}`}>
      <div className="relative">
        <select
          value={selectedProvince}
          onChange={handleProvinceChange}
          disabled={disabled || loading}
          className={selectBaseClass}
          aria-label="选择省份"
        >
          <option value="">请选择省份</option>
          {provinces.map((p) => (
            <option key={p.code} value={p.code}>
              {p.name}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
          ▾
        </span>
      </div>

      <div className="relative">
        <select
          value={selectedCity}
          onChange={handleCityChange}
          disabled={disabled || !selectedProvince}
          className={selectBaseClass}
          aria-label="选择城市"
        >
          <option value="">请选择城市</option>
          {cities.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
          ▾
        </span>
      </div>

      <div className="relative">
        <select
          value={selectedDistrict}
          onChange={handleDistrictChange}
          disabled={disabled || !selectedCity}
          className={selectBaseClass}
          aria-label="选择区县"
        >
          <option value="">请选择区县</option>
          {districts.map((d) => (
            <option key={d.code} value={d.code}>
              {d.name}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
          ▾
        </span>
      </div>
    </div>
  );
};

export default RegionPicker;
