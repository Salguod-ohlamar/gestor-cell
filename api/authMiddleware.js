import jwt from 'jsonwebtoken';
import { usersRepository } from './repositories.js';
import { API_PERMISSION_KEYS, getDefaultPermissions, USER_ROLES } from './permissions.js';
import 'dotenv/config';

const protect = async (req, res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Não autorizado, sem token.' });
  }

  const token = authorization.slice(7).trim();
  if (!token) {
    return res.status(401).json({ message: 'Não autorizado, sem token.' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    console.error(error);
    return res.status(401).json({ message: 'Não autorizado, token inválido.' });
  }

  if (!decoded || typeof decoded !== 'object' || decoded.id === undefined || decoded.id === null) {
    return res.status(401).json({ message: 'Não autorizado, token inválido.' });
  }

  let user;
  try {
    user = await usersRepository.findAuthDataById(decoded.id);
  } catch (error) {
    console.error('Erro ao carregar usuário autenticado:', error);
    return res.status(500).json({ message: 'Erro no servidor ao validar autenticação.' });
  }

  if (!user) {
    return res.status(401).json({ message: 'Não autorizado, usuário não encontrado.' });
  }

  const defaultPermissions = getDefaultPermissions(user.role);
  const permissions = { ...defaultPermissions, ...(user.permissions || {}) };
  if (user.role === USER_ROLES.ROOT) {
    Object.keys(defaultPermissions).forEach(permission => { permissions[permission] = true; });
  }

  req.user = {
    ...decoded,
    id: user.id,
    role: user.role,
    name: user.name,
    permissions,
  };
  return next();
};

const adminOnly = (roles) => (req, res, next) => {
    // O usuário 'root' tem acesso a tudo. Para outros, verifica se a role está na lista.
    if (req.user.role !== USER_ROLES.ROOT && !roles.includes(req.user.role)) {
        return res.status(403).json({ message: 'Acesso negado. Permissão insuficiente.' });
    }
    next();
};

const hasAnyPermission = (...permissions) => (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ message: 'Não autorizado.' });
    }

    const invalidPermissions = permissions.filter(permission => !API_PERMISSION_KEYS.has(permission));
    if (invalidPermissions.length > 0) {
        console.error(`Permissões não classificadas como permissões de API: ${invalidPermissions.join(', ')}`);
        return res.status(500).json({ message: 'Erro na configuração de autorização da API.' });
    }

    if (req.user.role === USER_ROLES.ROOT) {
        return next();
    }

    if (permissions.some(permission => req.user.permissions?.[permission] === true)) {
        return next();
    }

    return res.status(403).json({ message: 'Acesso negado. Permissão específica insuficiente.' });
};

const hasPermission = permission => hasAnyPermission(permission);

export { protect, adminOnly, hasAnyPermission, hasPermission };
