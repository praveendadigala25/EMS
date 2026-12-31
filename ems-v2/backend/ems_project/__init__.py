import pymysql

# Patch version_info so Django 5.2+ accepts PyMySQL as a drop-in mysqlclient replacement
pymysql.version_info = (2, 2, 1, "final", 0)
pymysql.install_as_MySQLdb()
