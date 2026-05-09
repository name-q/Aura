import React, { useState, useEffect, useCallback } from 'react';
import { regionService, type Region } from '../../services/region';

export interface RegionValue {
  provinceCode: string;
  provinceName: string;
  cityCode: string;
  cityName: string;
  districtCode: string;
  districtName: string;
}

interface RegionPickerProps {
  value?: Partial<RegionValue>;
  onChange?: (value: RegionValue) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * 省市区三级联动选择器
 * 按需加载子级数据，支持搜索
 */
export const RegionPicker: React.FC<RegionPickerProps> = ({
  value,
  onChange,
  disabled = false,
  className = '',
}) => {
  const [provinces, setProvinces] = useState<Region[]>([]);
  const [cities, setCities] = useState<Region[]>([]);
  const [districts, setDistricts] = useState<Region[]>([]);

  const [selectedProvince, setSelectedProvince] = useState<string>(value?.provinceCode || '');
  const [selectedCity, setSelectedCity] = useState<string>(value?.cityCode || '');
  const [selectedDistrict, setSelectedDistrict] = useState<string>(value?.districtCode || '');

  const [loadingProvinces, setLoadingProvinces] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);

  // 加载省份列表
  useEffect(() => {
    const loadProvinces = async () => {
      setLoadingProvinces(true);
      try {
        const list = await regionService.getList();
        setProvinces(list);
      } catch {
        setProvinces([]);
      } finally {
        setLoadingProvinces(false);
      }
    };
    loadProvinces();
  }, []);

  // 加载城市列表
  useEffect(() => {
    if (!selectedProvince) {
      setCities([]);
      setDistricts([]);
      return;
    }
    const loadCities = async () => {
      setLoadingCities(true);
      try {
        const list = await regionService.getList(selectedProvince);
        setCities(list);
      } catch {
        setCities([]);
      } finally {
        setLoadingCities(false);
      }
    };
    loadCities();
  }, [selectedProvince]);

  // 加载区县列表
  useEffect(() => {
    if (!selectedCity) {
      setDistricts([]);
      return;
    }
    const loadDistricts = async () => {
      setLoadingDistricts(true);
      try {
        const list = await regionService.getList(selectedCity);
        setDistricts(list);
      } catch {
        setDistricts([]);
      } finally {
        setLoadingDistricts(false);
      }
    };
    loadDistricts();
  }, [selectedCity]);

  // 外部 value 变化时同步内部状态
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
  }, [value?.provinceCode, value?.cityCode, value?.districtCode]);

  const handleProvinceChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const code = e.target.value;
    setSelectedProvince(code);
    setSelectedCity('');
    setSelectedDistrict('');
    setCities([]);
    setDistricts([]);
  }, []);

  const handleCityChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const code = e.target.value;
    setSelectedCity(code);
    setSelectedDistrict('');
    setDistricts([]);
  }, []);

  const handleDistrictChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const code = e.target.value;
    setSelectedDistrict(code);

    // 三级都选完后触发 onChange
    if (code && selectedProvince && selectedCity) {
      const province = provinces.find((p) => p.code === selectedProvince);
      const city = cities.find((c) => c.code === selectedCity);
      const district = districts.find((d) => d.code === code);

      if (province && city && district && onChange) {
        onChange({
          provinceCode: province.code,
          provinceName: province.name,
          cityCode: city.code,
          cityName: city.name,
          districtCode: district.code,
          districtName: district.name,
        });
      }
    }
  }, [selectedProvince, selectedCity, provinces, cities, districts, onChange]);

  const selectBaseClass =
    'h-[44px] bg-surface-bright border border-outline-variant rounded-lg px-3 font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

  return (
    <div className={`grid grid-cols-3 gap-3 ${className}`}>
      {/* 省份 */}
      <select
        className={selectBaseClass}
        value={selectedProvince}
        onChange={handleProvinceChange}
        disabled={disabled || loadingProvinces}
        aria-label="选择省份"
      >
        <option value="">
          {loadingProvinces ? '加载中...' : '选择省份'}
        </option>
        {provinces.map((p) => (
          <option key={p.code} value={p.code}>
            {p.name}
          </option>
        ))}
      </select>

      {/* 城市 */}
      <select
        className={selectBaseClass}
        value={selectedCity}
        onChange={handleCityChange}
        disabled={disabled || !selectedProvince || loadingCities}
        aria-label="选择城市"
      >
        <option value="">
          {loadingCities ? '加载中...' : '选择城市'}
        </option>
        {cities.map((c) => (
          <option key={c.code} value={c.code}>
            {c.name}
          </option>
        ))}
      </select>

      {/* 区县 */}
      <select
        className={selectBaseClass}
        value={selectedDistrict}
        onChange={handleDistrictChange}
        disabled={disabled || !selectedCity || loadingDistricts}
        aria-label="选择区县"
      >
        <option value="">
          {loadingDistricts ? '加载中...' : '选择区县'}
        </option>
        {districts.map((d) => (
          <option key={d.code} value={d.code}>
            {d.name}
          </option>
        ))}
      </select>
    </div>
  );
};
