import React, { useState, useEffect } from 'react';
import {
  Table, Button, Space, Card, message, Modal, Form, Input, Select, Tag, Popconfirm, Typography,
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined,
} from '@ant-design/icons';
import {
  getUsers, createUser, updateUser, deleteUser, getRoles,
  type UserInfo, type UserPayload, type Role,
} from '@/services/settings';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import './Users.less';

const { Text } = Typography;

const statusMap: Record<string, { text: string; color: string }> = {
  ACTIVE: { text: '正常', color: 'success' },
  DISABLED: { text: '禁用', color: 'error' },
  PENDING: { text: '待激活', color: 'warning' },
};

const UsersPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<UserInfo[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState('');
  const [roles, setRoles] = useState<Role[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserInfo | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  const fetchData = async () => {
    setLoading(true);
    try {
      const res: any = await getUsers({ page, pageSize, keyword });
      setData(res.data?.items || []);
      setTotal(res.data?.total || 0);
    } catch (e: any) {
      message.error(e.message || '获取用户列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const res: any = await getRoles();
      setRoles(Array.isArray(res.data) ? res.data : (Array.isArray(res) ? res : []));
    } catch (e: any) {
      // ignore
    }
  };

  useEffect(() => {
    fetchData();
    fetchRoles();
  }, [page, pageSize]);

  const handleSearch = () => {
    setPage(1);
    fetchData();
  };

  const handleAdd = () => {
    setEditingUser(null);
    form.resetFields();
    setModalOpen(true);
  };

  const handleEdit = (record: UserInfo) => {
    setEditingUser(record);
    form.setFieldsValue({
      username: record.username,
      realName: record.realName,
      phone: record.phone,
      email: record.email,
      roleId: record.roleId,
      status: record.status,
    });
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteUser(id);
      message.success('删除成功');
      fetchData();
    } catch (e: any) {
      message.error(e.message || '删除失败');
    }
  };

  const handleToggleStatus = async (record: UserInfo) => {
    try {
      const newStatus = record.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
      await updateUser(record.id, { status: newStatus });
      message.success('状态更新成功');
      fetchData();
    } catch (e: any) {
      message.error(e.message || '操作失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      if (editingUser) {
        const payload: Partial<UserPayload> = {
          username: values.username,
          realName: values.realName,
          phone: values.phone,
          email: values.email,
          roleId: values.roleId,
          status: values.status,
        };
        if (values.password) payload.password = values.password;
        await updateUser(editingUser.id, payload);
        message.success('更新成功');
      } else {
        await createUser(values);
        message.success('创建成功');
      }
      setModalOpen(false);
      form.resetFields();
      fetchData();
    } catch (e: any) {
      if (e.message) message.error(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const columns: ColumnsType<UserInfo> = [
    {
      title: '用户名',
      dataIndex: 'username',
      render: (name: string) => (
        <Space>
          <UserOutlined style={{ color: '#8c8c8c' }} />
          <Text strong>{name}</Text>
        </Space>
      ),
    },
    {
      title: '姓名',
      dataIndex: 'realName',
      render: (v: string) => v || <Text type="secondary">-</Text>,
    },
    {
      title: '手机',
      dataIndex: 'phone',
      width: 130,
      render: (v: string) => v || '-',
    },
    {
      title: '角色',
      dataIndex: ['role', 'name'],
      width: 120,
      render: (name: string) => <Tag>{name}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 80,
      render: (s: string) => {
        const item = statusMap[s];
        return <Tag color={item?.color}>{item?.text || s}</Tag>;
      },
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      width: 150,
      render: (v: string) => dayjs(v).format('YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      width: 200,
      render: (_, record) => (
        <Space size="small">
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEdit(record)}>
            编辑
          </Button>
          <Button
            type="link"
            size="small"
            onClick={() => handleToggleStatus(record)}
          >
            {record.status === 'ACTIVE' ? '禁用' : '启用'}
          </Button>
          {record.username !== 'admin' && (
            <Popconfirm title="确定删除该用户？" onConfirm={() => handleDelete(record.id)}>
              <Button type="link" size="small" danger icon={<DeleteOutlined />}>
                删除
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="users-page">
      <Card bordered={false}>
        <div className="toolbar">
          <div className="toolbar-title">
            <h3>用户管理</h3>
            <Text type="secondary">管理系统用户账号及角色分配</Text>
          </div>
          <Space>
            <Input.Search
              placeholder="搜索用户名/姓名/手机"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onSearch={handleSearch}
              style={{ width: 220 }}
              allowClear
            />
            <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
              新增用户
            </Button>
          </Space>
        </div>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={data}
          loading={loading}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showTotal: (t) => `共 ${t} 条`,
            onChange: (p, ps) => { setPage(p); setPageSize(ps); },
          }}
        />
      </Card>

      <Modal
        title={editingUser ? '编辑用户' : '新增用户'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => { setModalOpen(false); form.resetFields(); }}
        confirmLoading={submitting}
        width={520}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="username"
            label="用户名"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input placeholder="登录用户名" maxLength={30} disabled={!!editingUser} />
          </Form.Item>
          <Form.Item
            name="password"
            label={editingUser ? '新密码（留空不修改）' : '密码'}
            rules={editingUser ? [] : [{ required: true, message: '请输入密码' }]}
          >
            <Input.Password placeholder={editingUser ? '留空则不修改密码' : '请输入密码'} />
          </Form.Item>
          <Form.Item name="realName" label="姓名">
            <Input placeholder="真实姓名" maxLength={20} />
          </Form.Item>
          <Form.Item name="phone" label="手机号">
            <Input placeholder="手机号码" maxLength={11} />
          </Form.Item>
          <Form.Item name="email" label="邮箱">
            <Input placeholder="邮箱地址" maxLength={50} />
          </Form.Item>
          <Form.Item
            name="roleId"
            label="角色"
            rules={[{ required: true, message: '请选择角色' }]}
          >
            <Select placeholder="选择角色">
              {roles.map((role) => (
                <Select.Option key={role.id} value={role.id}>{role.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="status" label="状态" initialValue="ACTIVE">
            <Select>
              <Select.Option value="ACTIVE">正常</Select.Option>
              <Select.Option value="DISABLED">禁用</Select.Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default UsersPage;
