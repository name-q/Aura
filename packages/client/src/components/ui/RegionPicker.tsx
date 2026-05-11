import React, { useState, useEffect, useCallback } from 'react';
import { regionService, type Region } from '../../services/region';
import { CustomSelect, type SelectOption } from './CustomSelect';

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
 * 使用 CustomSelect 替代原生 select，避免系统样式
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
        setProvinces(Array.isArray(list) ? list : []);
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
        setCities(Array.isArray(list) ? list : []);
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
        setDistricts(Array.isArray(list) ? list : []);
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

  const handleProvinceChange = useCallback((code: string) => {
    setSelectedProvince(code);
    setSelectedCity('');
    setSelectedDistrict('');
    setCities([]);
    setDistricts([]);
  }, []);

  const handleCityChange = useCallback((code: string) => {
    setSelectedCity(code);
    setSelectedDistrict('');
    setDistricts([]);
  }, []);

  const handleDistrictChange = useCallback((code: string) => {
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

  const toOptions = (list: Region[]): SelectOption[] =>
    list.map((item) => ({ value: item.code, label: item.name }));

  return (
    <div className={`grid grid-cols-3 gap-3 ${className}`}>
      {/* 省份 */}
      <CustomSelect
        options={toOptions(provinces)}
        value={selectedProvince}
        onChange={handleProvinceChange}
        placeholder={loadingProvinces ? '加载中...' : '选择省份'}
        disabled={disabled || loadingProvinces}
        searchable={true}
        aria-label="选择省份"
      />

      {/* 城市 */}
      <CustomSelect
        options={toOptions(cities)}
        value={selectedCity}
        onChange={handleCityChange}
        placeholder={loadingCities ? '加载中...' : '选择城市'}
        disabled={disabled || !selectedProvince || loadingCities}
        searchable={true}
        aria-label="选择城市"
      />

      {/* 区县 */}
      <CustomSelect
        options={toOptions(districts)}
        value={selectedDistrict}
        onChange={handleDistrictChange}
        placeholder={loadingDistricts ? '加载中...' : '选择区县'}
        disabled={disabled || !selectedCity || loadingDistricts}
        searchable={true}
        aria-label="选择区县"
      />
    </div>
  );
};
