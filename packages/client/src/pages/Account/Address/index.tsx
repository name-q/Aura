import React, { useState } from 'react';
import { Icon } from '../../../components/ui/Icon';
import { Button } from '../../../components/ui/Button';

interface Address {
  id: string;
  name: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  detail: string;
  isDefault: boolean;
}

const mockAddresses: Address[] = [
  {
    id: '1',
    name: '陈伟',
    phone: '138 0000 0000',
    province: '上海市',
    city: '上海市',
    district: '浦东新区',
    detail: '张江高科技园区博云路2号',
    isDefault: true,
  },
  {
    id: '2',
    name: '陈伟',
    phone: '138 0000 0000',
    province: '北京市',
    city: '北京市',
    district: '朝阳区',
    detail: '望京SOHO T3 1201',
    isDefault: false,
  },
];

const AddressPage: React.FC = () => {
  const [addresses] = useState<Address[]>(mockAddresses);

  return (
    <div className="flex flex-col gap-stack-md">
      <div className="flex justify-between items-center">
        <h2 className="font-h3 text-h3 text-primary">收货地址</h2>
        <Button variant="primary">
          <Icon name="add" size={18} className="mr-1" />
          新增地址
        </Button>
      </div>

      <div className="flex flex-col gap-4">
        {addresses.map((addr) => (
          <div
            key={addr.id}
            className="bg-surface-container-lowest p-6 border border-surface-variant rounded-lg flex flex-col md:flex-row justify-between gap-4"
          >
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-3">
                <span className="font-label-sm text-label-sm text-primary font-medium">
                  {addr.name}
                </span>
                <span className="font-caption text-caption text-on-surface-variant">
                  {addr.phone}
                </span>
                {addr.isDefault && (
                  <span className="font-caption text-caption bg-primary text-on-primary px-2 py-0.5 rounded">
                    默认
                  </span>
                )}
              </div>
              <p className="font-body-md text-body-md text-on-surface-variant">
                {addr.province} {addr.city} {addr.district} {addr.detail}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <button className="font-label-sm text-label-sm text-primary hover:underline flex items-center gap-1">
                <Icon name="edit" size={16} /> 编辑
              </button>
              <button className="font-label-sm text-label-sm text-error hover:underline flex items-center gap-1">
                <Icon name="delete" size={16} /> 删除
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AddressPage;
