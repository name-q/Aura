import React, { useState, useEffect, useMemo } from 'react';
import {
  Table, Button, Space, Card, message, Modal, Form, Input, Checkbox, Popconfirm, Tag, Typography, Tooltip,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, SafetyOutlined, LockOutlined, CheckCircleOutlined,
} from '@ant-design/icons';
import {
  getRoles, createRole, updateRole, deleteRole, getPermissions,
  type Role, type RolePayload, type Permission,
} from '@/services/settings';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import './Roles.less';

const { Text } = Typography;

const RolesPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  const fetchRoles = async () => {
    setLoading(true);
    try {
      const res: any = await getRoles();
      setRoles(Array.isArray(res.data) ? res.data : (Array.isArray(res) ? res : []));
    } catch (e: any) {
      message.error(e.message || '获取角色列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchPermissions = async () => {
    try {
      const res: any = await getPermissions();
      setPermissions(Array.isArray(res.data) ? res.data : (Array.isArray(res) ? res : []));
    } catch (e: any) {
      message.error(e.message || '获取权限列表失败');
    }
  };

  useEffect(() => {
    fetchRoles();
    fetchPermissions();
  }, []);

  const handleAdd = () => {
    setEditingRole(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (record: Role) => {
    if (record.name === 'admin') {
      message.warning('管理员角色不可编辑');
      return;
    }
    setEditingRole(record);
    let perms = Array.isArray(record.permissions) ? record.permissions : [];
    if (perms.includes('*')) {
      perms = permissions.map((p) => p.key);
    }
    form.setFieldsValue({
      name: record.name,
      description: record.description,
      permissions: perms,
    });
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteRole(id);
      message.success('删除成功');
      fetchRoles();
    } catch (e: any) {
      message.error(e.message || '删除失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      const payload: RolePayload = {
        name: values.name,
        description: values.description || '',
        permissions: values.permissions || [],
      };
      if (editingRole) {
        await updateRole(editingRole.id, payload);
        message.success('更新成功');
      } else {
        await createRole(payload);
        message.success('创建成功');
      }
      setModalOpen(false);
      form.resetFields();
      fetchRoles();
    } catch (e: any) {
      if (e.message) message.error(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  // 按 group 分组权限
  const permissionGroups = useMemo(() => {
    return permissions.reduce<Record<string, Permission[]>>((acc, p) => {
      if (!acc[p.group]) acc[p.group] = [];
      acc[p.group].push(p);
      return acc;
    }, {});
  }, [permissions]);

  const groupLabels: Record<string, string> = {
    dashboard: '仪表盘',
    product: '商品管理',
    category: '分类管理',
    inventory: '库存管理',
    order: '订单管理',
    enterprise: '企业管理',
    finance: '财务管理',
    invoice: '发票管理',
    user: '用户管理',
    role: '角色管理',
    setting: '系统设置',
  };

  const isAdminRole = (record: Role) => record.name === 'admin';

  const columns: ColumnsType<Role> = [
    {
      title: '角色名称',
      dataIndex: 'name',
      render: (name: string, record: Role) => (
        <Space>
          {isAdminRole(record) ? (
            <LockOutlined style={{ color: '#faad14' }} />
          ) : (
            <SafetyOutlined style={{ color: '#8c8c8c' }} />
          )}
          <Text strong>{name}</Text>
          {isAdminRole(record) && <Tag color="gold" style={{ marginLeft: 4 }}>系统</Tag>}
        </Space>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      ellipsis: true,
      render: (v: string) => v || <Text type="secondary">-</Text>,
    },
    {
      title: '权限',
      dataIndex: 'permissions',
      width: 140,
      render: (perms: string[], record: Role) => {
        if (perms?.includes('*') || isAdminRole(record)) {
          return <Tag color="gold">全部权限</Tag>;
        }
        const count = perms?.length || 0;
        if (count === 0) return <Tag>无权限</Tag>;
        // 统一显示数量，hover 显示详情
        const totalCount = permissions.length;
        if (count >= totalCount && totalCount > 0) {
          return <Tag color="gold">全部权限 ({count})</Tag>;
        }
        return (
          <Tooltip title={perms.map(p => {
            const found = permissions.find(item => item.key === p);
            return found ? found.label : p;
          }).join('、')}>
            <Tag color="blue">{count} 项权限</Tag>
          </Tooltip>
        );
      },
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      width: 170,
      render: (v: string) => v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '-',
    },
    {
      title: '操作',
      width: 150,
      render: (_, record) => {
        if (isAdminRole(record)) {
          return (
            <Tooltip title="管理员角色不可编辑">
              <Button type="link" size="small" disabled icon={<LockOutlined />}>
                受保护
              </Button>
            </Tooltip>
          );
        }
        return (
          <Space size="small">
            <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
              编辑
            </Button>
            {!record.isSystem && (
              <Popconfirm title="确定删除该角色？" onConfirm={() => handleDelete(record.id)}>
                <Button type="link" size="small" danger icon={<DeleteOutlined />}>
                  删除
                </Button>
              </Popconfirm>
            )}
          </Space>
        );
      },
    },
  ];

  // 全选/取消全选
  const allPermKeys = useMemo(() => permissions.map(p => p.key), [permissions]);

  const PermissionFormItem: React.FC = () => {
    const selectedPerms: string[] = Form.useWatch('permissions', form) || [];
    const isAllSelected = selectedPerms.length >= allPermKeys.length && allPermKeys.length > 0;

    const handleSelectAll = () => {
      if (isAllSelected) {
        form.setFieldsValue({ permissions: [] });
      } else {
        form.setFieldsValue({ permissions: [...allPermKeys] });
      }
    };

    return (
      <Form.Item name="permissions" label="权限配置">
        <div className="permission-config">
          <div className="permission-header">
            <Button
              size="small"
              type={isAllSelected ? 'primary' : 'default'}
              icon={isAllSelected ? <CheckCircleOutlined /> : undefined}
              onClick={handleSelectAll}
            >
              {isAllSelected ? '取消全选' : '全选'}
            </Button>
            <Text type="secondary" style={{ marginLeft: 12 }}>
              已选 {selectedPerms.length} / {allPermKeys.length} 项权限
            </Text>
          </div>
          {/* 全选时只显示汇总，不展开所有勾选框 */}
          {isAllSelected ? (
            <div className="permission-all-selected">
              <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 24 }} />
              <Text style={{ marginLeft: 8 }}>已选择全部 {allPermKeys.length} 项权限</Text>
            </div>
          ) : (
            <Checkbox.Group value={selectedPerms} onChange={(vals) => form.setFieldsValue({ permissions: vals })}>
              {Object.keys(permissionGroups).length > 0 ? (
                <div className="permission-groups">
                  {Object.entries(permissionGroups).map(([group, perms]) => (
                    <div key={group} className="permission-group">
                      <div className="group-label">{groupLabels[group] || group}</div>
                      <div className="permission-items">
                        {perms.map((p) => (
                          <Checkbox key={p.key} value={p.key}>{p.label}</Checkbox>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Space direction="vertical">
                  <Checkbox value="product:view">商品查看</Checkbox>
                  <Checkbox value="product:edit">商品编辑</Checkbox>
                  <Checkbox value="order:view">订单查看</Checkbox>
                  <Checkbox value="order:edit">订单处理</Checkbox>
                </Space>
              )}
            </Checkbox.Group>
          )}
        </div>
      </Form.Item>
    );
  };

  return (
    <div className="roles-page">
      <Card bordered={false}>
        <div className="toolbar">
          <div className="toolbar-title">
            <h3>角色管理</h3>
            <Text type="secondary">管理系统角色及其权限配置</Text>
          </div>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增角色
          </Button>
        </div>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={roles}
          loading={loading}
          pagination={false}
        />
      </Card>

      <Modal
        title={editingRole ? '编辑角色' : '新增角色'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => { setModalOpen(false); form.resetFields(); }}
        confirmLoading={submitting}
        width={640}
        destroyOnClose
      >
        <Form form={form} layout="vertical" className="role-form">
          <Form.Item
            name="name"
            label="角色名称"
            rules={[{ required: true, message: '请输入角色名称' }]}
          >
            <Input placeholder="如：运营管理员" maxLength={20} />
          </Form.Item>
          <Form.Item name="description" label="角色描述">
            <Input.TextArea rows={2} placeholder="描述该角色的职责范围" maxLength={100} />
          </Form.Item>
          <PermissionFormItem />
        </Form>
      </Modal>
    </div>
  );
};

export default RolesPage;
